import { Router, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Application, ApplicationStatus } from '../entities/Application';
import { Review } from '../entities/Review';
import { Notification } from '../entities/Notification';
import { UserRole } from '../entities/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// Get pending reviews
router.get('/pending', authMiddleware, roleMiddleware(UserRole.ADMIN, UserRole.REVIEWER), async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Application);
  const apps = await repo.find({
    where: { status: ApplicationStatus.PENDING },
    relations: ['user', 'certType'],
    order: { createdAt: 'ASC' },
  });
  res.json(apps);
});

// Get review history
router.get('/', authMiddleware, roleMiddleware(UserRole.ADMIN, UserRole.REVIEWER), async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Review);
  const reviews = await repo.find({
    where: { reviewerId: req.user!.id },
    relations: ['application'],
    order: { createdAt: 'DESC' },
  });
  res.json(reviews);
});

// Submit review
router.post('/', authMiddleware, roleMiddleware(UserRole.ADMIN, UserRole.REVIEWER), async (req: AuthRequest, res: Response) => {
  try {
    const { applicationId, action, comment } = req.body;
    if (!['approved', 'rejected'].includes(action)) {
      return res.status(400).json({ message: '审核结果无效' });
    }

    const appRepo = AppDataSource.getRepository(Application);
    const app = await appRepo.findOneBy({ id: applicationId });
    if (!app) return res.status(404).json({ message: '申请不存在' });
    if (app.status !== ApplicationStatus.PENDING) {
      return res.status(400).json({ message: '申请不在待审核状态' });
    }

    const reviewRepo = AppDataSource.getRepository(Review);
    const review = reviewRepo.create({
      applicationId,
      reviewerId: req.user!.id,
      action,
      comment,
    });
    await reviewRepo.save(review);

    app.status = action === 'approved' ? ApplicationStatus.APPROVED : ApplicationStatus.REJECTED;
    await appRepo.save(app);

    // Notify applicant
    const notifRepo = AppDataSource.getRepository(Notification);
    const notif = notifRepo.create({
      userId: app.userId,
      title: action === 'approved' ? '申请已通过' : '申请被驳回',
      content: `您的申请 #${app.applicationNo} 已被${action === 'approved' ? '通过' : '驳回'}。${comment ? '审核意见：' + comment : ''}`,
      type: 'review_result',
    });
    await notifRepo.save(notif);

    res.json(review);
  } catch { res.status(500).json({ message: '服务器错误' }); }
});

export default router;
