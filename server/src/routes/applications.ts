import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AppDataSource } from '../data-source';
import { Application, ApplicationStatus } from '../entities/Application';
import { CertificateType } from '../entities/CertificateType';
import { Notification } from '../entities/Notification';
import { UserRole } from '../entities/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

function generateAppNo(): string {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `APP${y}${m}${d}${rand}`;
}

// List applications
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Application);
  const where: any = {};
  if (req.user!.role === UserRole.APPLICANT) {
    where.userId = req.user!.id;
  }
  if (req.query.status) {
    where.status = req.query.status;
  }
  const apps = await repo.find({
    where,
    relations: ['user', 'certType'],
    order: { createdAt: 'DESC' },
  });
  res.json(apps);
});

// Get single application
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Application);
  const app = await repo.findOne({
    where: { id: parseInt(req.params.id) },
    relations: ['user', 'certType'],
  });
  if (!app) return res.status(404).json({ message: '申请不存在' });
  if (req.user!.role === UserRole.APPLICANT && app.userId !== req.user!.id) {
    return res.status(403).json({ message: '无权查看' });
  }
  res.json(app);
});

// Create application
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { certTypeId, formData, remark } = req.body;
    const certTypeRepo = AppDataSource.getRepository(CertificateType);
    const certType = await certTypeRepo.findOneBy({ id: certTypeId });
    if (!certType) return res.status(400).json({ message: '证件类型不存在' });

    const repo = AppDataSource.getRepository(Application);
    const app = repo.create({
      applicationNo: generateAppNo(),
      userId: req.user!.id,
      certTypeId,
      formData,
      remark,
      status: ApplicationStatus.DRAFT,
    });
    await repo.save(app);
    const saved = await repo.findOne({ where: { id: app.id }, relations: ['user', 'certType'] });
    res.json(saved);
  } catch { res.status(500).json({ message: '服务器错误' }); }
});

// Update application
router.put('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Application);
  const app = await repo.findOneBy({ id: parseInt(req.params.id) });
  if (!app) return res.status(404).json({ message: '申请不存在' });
  if (app.userId !== req.user!.id) return res.status(403).json({ message: '无权修改' });
  if (app.status !== ApplicationStatus.DRAFT) return res.status(400).json({ message: '只能修改草稿状态的申请' });

  Object.assign(app, req.body);
  await repo.save(app);
  const saved = await repo.findOne({ where: { id: app.id }, relations: ['user', 'certType'] });
  res.json(saved);
});

// Submit application
router.post('/:id/submit', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Application);
  const app = await repo.findOneBy({ id: parseInt(req.params.id) });
  if (!app) return res.status(404).json({ message: '申请不存在' });
  if (app.userId !== req.user!.id) return res.status(403).json({ message: '无权操作' });
  if (app.status !== ApplicationStatus.DRAFT) return res.status(400).json({ message: '只能提交草稿状态的申请' });

  app.status = ApplicationStatus.PENDING;
  await repo.save(app);

  // Notify admins and reviewers
  const notifRepo = AppDataSource.getRepository(Notification);
  const adminUsers = await AppDataSource.getRepository('User' as any).find({
    where: [{ role: UserRole.ADMIN }, { role: UserRole.REVIEWER }],
  }) as any[];
  for (const admin of adminUsers) {
    const notif = notifRepo.create({
      userId: admin.id,
      title: '新的办证申请',
      content: `申请人 ${req.user!.username} 提交了申请 #${app.applicationNo}`,
      type: 'new_application',
    });
    await notifRepo.save(notif);
  }

  res.json(app);
});

// Delete application
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Application);
  const app = await repo.findOneBy({ id: parseInt(req.params.id) });
  if (!app) return res.status(404).json({ message: '申请不存在' });
  if (app.userId !== req.user!.id && req.user!.role !== UserRole.ADMIN) {
    return res.status(403).json({ message: '无权删除' });
  }
  await repo.delete(app.id);
  res.json({ message: '删除成功' });
});

export default router;
