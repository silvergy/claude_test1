import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn,
  CreateDateColumn, UpdateDateColumn
} from 'typeorm';
import { User } from './User';
import { CertificateType } from './CertificateType';

export enum ApplicationStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ISSUED = 'issued',
}

@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', unique: true, length: 30 })
  applicationNo!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'int' })
  userId!: number;

  @ManyToOne(() => CertificateType)
  @JoinColumn({ name: 'certTypeId' })
  certType!: CertificateType;

  @Column({ type: 'int' })
  certTypeId!: number;

  @Column({ type: 'varchar', length: 20, default: ApplicationStatus.DRAFT })
  status!: string;

  @Column({ type: 'simple-json', nullable: true })
  formData!: Record<string, any>;

  @Column({ type: 'simple-json', nullable: true })
  attachments!: { name: string; path: string }[];

  @Column({ type: 'text', nullable: true })
  remark!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
