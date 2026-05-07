import { Router, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Application, ApplicationStatus } from '../entities/Application';
import { Review } from '../entities/Review';
import { Certificate } from '../entities/Certificate';
import { CertificateType } from '../entities/CertificateType';
import { Notification } from '../entities/Notification';
import { UserRole } from '../entities/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
const certRepo = AppDataSource.getRepository(Certificate);

function generateCertNo(certType: CertificateType): string {
  const date = new Date();
  const y = date.getFullYear();
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${certType.code}${y}${rand}`;
}

// List all certificates
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Certificate);
  const where: any = {};
  if (req.user!.role === UserRole.APPLICANT) {
    where.userId = req.user!.id;
  }
  if (req.query.status) where.status = req.query.status;
  const certs = await repo.find({
    where,
    relations: ['user', 'certType', 'application'],
    order: { createdAt: 'DESC' },
  });
  res.json(certs);
});

// Get certificate detail
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  const cert = await certRepo.findOne({
    where: { id: parseInt(req.params.id) },
    relations: ['user', 'certType', 'application'],
  });
  if (!cert) return res.status(404).json({ message: '证件不存在' });
  if (req.user!.role === UserRole.APPLICANT && cert.userId !== req.user!.id) {
    return res.status(403).json({ message: '无权查看' });
  }
  res.json(cert);
});

// Issue certificate (for reviewer/admin)
router.post('/issue', authMiddleware, roleMiddleware(UserRole.ADMIN, UserRole.REVIEWER), async (req: AuthRequest, res: Response) => {
  try {
    const { applicationId } = req.body;
    const appRepo = AppDataSource.getRepository(Application);
    const app = await appRepo.findOne({
      where: { id: applicationId },
      relations: ['certType'],
    });
    if (!app) return res.status(404).json({ message: '申请不存在' });
    if (app.status !== ApplicationStatus.APPROVED) {
      return res.status(400).json({ message: '申请尚未通过审核' });
    }

    const cert = certRepo.create({
      certNo: generateCertNo(app.certType),
      applicationId: app.id,
      userId: app.userId,
      certTypeId: app.certTypeId,
      issuedAt: new Date(),
      expireAt: app.certType.validityDays > 0
        ? new Date(Date.now() + app.certType.validityDays * 86400000)
        : undefined,
    });
    await certRepo.save(cert);

    app.status = ApplicationStatus.ISSUED;
    await appRepo.save(app);

    // Notify applicant
    const notifRepo = AppDataSource.getRepository(Notification);
    const notif = notifRepo.create({
      userId: app.userId,
      title: '证件已签发',
      content: `您的申请 #${app.applicationNo} 已通过审核，证书编号为 ${cert.certNo}`,
      type: 'cert_issued',
    });
    await notifRepo.save(notif);

    const saved = await certRepo.findOne({ where: { id: cert.id }, relations: ['user', 'certType', 'application'] });
    res.json(saved);
  } catch { res.status(500).json({ message: '服务器错误' }); }
});

// Revoke certificate
router.post('/:id/revoke', authMiddleware, roleMiddleware(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const cert = await certRepo.findOneBy({ id: parseInt(req.params.id) });
  if (!cert) return res.status(404).json({ message: '证件不存在' });
  cert.status = 'revoked' as any;
  cert.remark = req.body.reason || '已注销';
  await certRepo.save(cert);

  const notifRepo = AppDataSource.getRepository(Notification);
  const notif = notifRepo.create({
    userId: cert.userId,
    title: '证件已注销',
    content: `您的证件 ${cert.certNo} 已被注销。原因：${cert.remark}`,
    type: 'cert_revoked',
  });
  await notifRepo.save(notif);

  res.json(cert);
});

export default router;
