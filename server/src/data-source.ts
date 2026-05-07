import { DataSource } from 'typeorm';
import { User } from './entities/User';
import { CertificateType } from './entities/CertificateType';
import { Application } from './entities/Application';
import { Review } from './entities/Review';
import { Certificate } from './entities/Certificate';
import { Notification } from './entities/Notification';

export const AppDataSource = new DataSource({
  type: 'sqljs',
  location: 'data/cert-platform.db',
  autoSave: true,
  synchronize: true,
  logging: false,
  entities: [User, CertificateType, Application, Review, Certificate, Notification],
});
