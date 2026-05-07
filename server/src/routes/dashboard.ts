import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source';
import { User, UserRole } from '../entities/User';
import { Application, ApplicationStatus } from '../entities/Application';
import { Certificate, CertStatus } from '../entities/Certificate';
import { CertificateType } from '../entities/CertificateType';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// Dashboard stats
router.get('/stats', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const appRepo = AppDataSource.getRepository(Application);
    const certRepo = AppDataSource.getRepository(Certificate);
    const typeRepo = AppDataSource.getRepository(CertificateType);

    const totalApps = await appRepo.count();
    const pendingApps = await appRepo.count({ where: { status: ApplicationStatus.PENDING } });
    const totalCerts = await certRepo.count({ where: { status: CertStatus.VALID } });
    const totalTypes = await typeRepo.count({ where: { isActive: true } });

    // Monthly applications
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const monthlyApps = await appRepo
      .createQueryBuilder('app')
      .select("strftime('%Y-%m', app.createdAt)", 'month')
      .addSelect('COUNT(*)', 'count')
      .where('app.createdAt >= :date', { date: sixMonthsAgo })
      .groupBy("strftime('%Y-%m', app.createdAt)")
      .orderBy('month', 'ASC')
      .getRawMany();

    res.json({ totalApps, pendingApps, totalCerts, totalTypes, monthlyApps });
  } catch (err) {
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
