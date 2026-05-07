import { Router, Response } from 'express';
import { AppDataSource } from '../data-source';
import { CertificateType } from '../entities/CertificateType';
import { UserRole } from '../entities/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// List all active types (any authenticated user)
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(CertificateType);
  const types = await repo.find({ order: { createdAt: 'DESC' } });
  res.json(types);
});

// Get single type
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(CertificateType);
  const type = await repo.findOneBy({ id: parseInt(req.params.id) });
  if (!type) return res.status(404).json({ message: '证件类型不存在' });
  res.json(type);
});

// Create type (admin/reviewer)
router.post('/', authMiddleware, roleMiddleware(UserRole.ADMIN, UserRole.REVIEWER), async (req: AuthRequest, res: Response) => {
  try {
    const { code, name, description, validityDays, fee, requiredMaterials } = req.body;
    const repo = AppDataSource.getRepository(CertificateType);
    const existing = await repo.findOneBy({ code });
    if (existing) return res.status(400).json({ message: '证件类型编码已存在' });
    const type = repo.create({ code, name, description, validityDays, fee, requiredMaterials });
    await repo.save(type);
    res.json(type);
  } catch { res.status(500).json({ message: '服务器错误' }); }
});

// Update type
router.put('/:id', authMiddleware, roleMiddleware(UserRole.ADMIN, UserRole.REVIEWER), async (req: AuthRequest, res: Response) => {
  try {
    const repo = AppDataSource.getRepository(CertificateType);
    const type = await repo.findOneBy({ id: parseInt(req.params.id) });
    if (!type) return res.status(404).json({ message: '证件类型不存在' });
    Object.assign(type, req.body);
    await repo.save(type);
    res.json(type);
  } catch { res.status(500).json({ message: '服务器错误' }); }
});

// Delete type
router.delete('/:id', authMiddleware, roleMiddleware(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const repo = AppDataSource.getRepository(CertificateType);
  const result = await repo.delete(parseInt(req.params.id));
  if (result.affected === 0) return res.status(404).json({ message: '证件类型不存在' });
  res.json({ message: '删除成功' });
});

export default router;
