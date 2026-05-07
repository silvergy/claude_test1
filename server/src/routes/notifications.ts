import { Router, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Notification } from '../entities/Notification';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// List notifications for current user
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Notification);
  const notifs = await repo.find({
    where: { userId: req.user!.id },
    order: { createdAt: 'DESC' },
    take: 50,
  });
  res.json(notifs);
});

// Get unread count
router.get('/unread-count', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Notification);
  const count = await repo.count({
    where: { userId: req.user!.id, isRead: false },
  });
  res.json({ count });
});

// Mark as read
router.put('/:id/read', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Notification);
  const notif = await repo.findOneBy({ id: parseInt(req.params.id), userId: req.user!.id });
  if (!notif) return res.status(404).json({ message: '通知不存在' });
  notif.isRead = true;
  await repo.save(notif);
  res.json(notif);
});

// Mark all as read
router.put('/read-all', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(Notification);
  await repo.update({ userId: req.user!.id, isRead: false }, { isRead: true });
  res.json({ message: '全部已读' });
});

export default router;
