import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn,
  CreateDateColumn, UpdateDateColumn
} from 'typeorm';
import { Application } from './Application';
import { User } from './User';
import { CertificateType } from './CertificateType';

export enum CertStatus {
  VALID = 'valid',
  EXPIRED = 'expired',
  REVOKED = 'revoked',
}

@Entity('certificates')
export class Certificate {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', unique: true, length: 50 })
  certNo!: string;

  @ManyToOne(() => Application)
  @JoinColumn({ name: 'applicationId' })
  application!: Application;

  @Column({ type: 'int' })
  applicationId!: number;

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

  @Column({ type: 'varchar', length: 20, default: CertStatus.VALID })
  status!: string;

  @Column({ type: 'datetime' })
  issuedAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  expireAt!: Date;

  @Column({ type: 'text', nullable: true })
  remark!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
