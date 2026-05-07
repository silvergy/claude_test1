import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source';
import { User, UserRole } from '../entities/User';
import { generateToken, authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// Login
router.post('/login', async (req: AuthRequest, res: Response) => {
  try {
    const { username, password } = req.body;
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOneBy({ username });
    if (!user) {
      return res.status(400).json({ message: '用户名或密码错误' });
    }
    if (user.status === 'disabled') {
      return res.status(400).json({ message: '账号已被禁用' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(400).json({ message: '用户名或密码错误' });
    }
    const token = generateToken({ id: user.id, username: user.username, role: user.role });
    res.json({
      token,
      user: { id: user.id, username: user.username, realName: user.realName, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// Register
router.post('/register', async (req: AuthRequest, res: Response) => {
  try {
    const { username, password, realName, phone, email } = req.body;
    const userRepo = AppDataSource.getRepository(User);
    const existing = await userRepo.findOneBy({ username });
    if (existing) {
      return res.status(400).json({ message: '用户名已存在' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = userRepo.create({
      username,
      password: hashed,
      realName,
      phone,
      email,
      role: UserRole.APPLICANT,
    });
    await userRepo.save(user);
    res.json({ message: '注册成功' });
  } catch (err) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// Get profile
router.get('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  const userRepo = AppDataSource.getRepository(User);
  const user = await userRepo.findOneBy({ id: req.user!.id });
  if (!user) return res.status(404).json({ message: '用户不存在' });
  const { password, ...info } = user;
  res.json(info);
});

export default router;
