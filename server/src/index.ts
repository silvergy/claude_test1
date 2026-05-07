import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { AppDataSource } from './data-source';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import certTypeRoutes from './routes/certificate-types';
import applicationRoutes from './routes/applications';
import reviewRoutes from './routes/reviews';
import certificateRoutes from './routes/certificates';
import notificationRoutes from './routes/notifications';
import dashboardRoutes from './routes/dashboard';

const app = express();
const PORT = 3001;

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/certificate-types', certTypeRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Initialize database and seed data
async function initialize() {
  try {
    await AppDataSource.initialize();
    console.log('Database initialized');

    // Seed default admin user
    const userRepo = AppDataSource.getRepository('User');
    const adminCount = await userRepo.count({ where: { role: 'admin' } });
    if (adminCount === 0) {
      const hashedPwd = await bcrypt.hash('admin123', 10);
      await userRepo.save([
        { username: 'admin', password: hashedPwd, realName: '系统管理员', role: 'admin', phone: '13800000000', email: 'admin@cert.com', status: 'active' },
        { username: 'reviewer', password: hashedPwd, realName: '审核员', role: 'reviewer', phone: '13800000001', email: 'reviewer@cert.com', status: 'active' },
        { username: 'applicant', password: hashedPwd, realName: '申请人', role: 'applicant', phone: '13800000002', email: 'applicant@cert.com', status: 'active' },
      ]);
      console.log('Default users created (password: admin123 for all)');
    }

    // Seed default certificate types
    const typeRepo = AppDataSource.getRepository('CertificateType');
    const typeCount = await typeRepo.count();
    if (typeCount === 0) {
      await typeRepo.save([
        { code: 'IDCARD', name: '居民身份证', description: '中华人民共和国居民身份证办理', validityDays: 1825, fee: 20, requiredMaterials: ['户口本', '近期免冠照片'], isActive: true },
        { code: 'PASSPORT', name: '护照', description: '中华人民共和国护照办理', validityDays: 3650, fee: 120, requiredMaterials: ['身份证', '近期免冠照片', '户口本'], isActive: true },
        { code: 'DRIVING', name: '驾驶证', description: '机动车驾驶证办理', validityDays: 2190, fee: 100, requiredMaterials: ['身份证', '体检报告', '近期免冠照片'], isActive: true },
        { code: 'BUSINESS', name: '营业执照', description: '企业营业执照办理', validityDays: 0, fee: 0, requiredMaterials: ['公司章程', '法人身份证', '注册地址证明'], isActive: true },
      ]);
      console.log('Default certificate types created');
    }
  } catch (error) {
    console.error('Initialization error:', error);
  }
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

initialize();
