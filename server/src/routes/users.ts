import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source';
import { User, UserRole, UserStatus } from '../entities/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// List users (admin only)
router.get('/', authMiddleware, roleMiddleware(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const userRepo = AppDataSource.getRepository(User);
  const users = await userRepo.find({ order: { createdAt: 'DESC' } });
  res.json(users.map(({ password, ...u }) => u));
});

// Create user
router.post('/', authMiddleware, roleMiddleware(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  try {
    const { username, password, realName, role, phone, email } = req.body;
    const userRepo = AppDataSource.getRepository(User);
    const existing = await userRepo.findOneBy({ username });
    if (existing) return res.status(400).json({ message: '用户名已存在' });
    const hashed = await bcrypt.hash(password, 10);
    const user = userRepo.create({ username, password: hashed, realName, role: role || UserRole.APPLICANT, phone, email });
    await userRepo.save(user);
    const { password: _, ...info } = user;
    res.json(info);
  } catch { res.status(500).json({ message: '服务器错误' }); }
});

// Update user
router.put('/:id', authMiddleware, roleMiddleware(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  try {
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOneBy({ id: parseInt(req.params.id) });
    if (!user) return res.status(404).json({ message: '用户不存在' });
    const { password, ...updates } = req.body;
    if (password) {
      updates.password = await bcrypt.hash(password, 10);
    }
    Object.assign(user, updates);
    await userRepo.save(user);
    const { password: _, ...info } = user;
    res.json(info);
  } catch { res.status(500).json({ message: '服务器错误' }); }
});

// Delete user
router.delete('/:id', authMiddleware, roleMiddleware(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const userRepo = AppDataSource.getRepository(User);
  const result = await userRepo.delete(parseInt(req.params.id));
  if (result.affected === 0) return res.status(404).json({ message: '用户不存在' });
  res.json({ message: '删除成功' });
});

export default router;
