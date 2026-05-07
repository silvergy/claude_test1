import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn,
  CreateDateColumn
} from 'typeorm';
import { Application } from './Application';
import { User } from './User';

@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Application)
  @JoinColumn({ name: 'applicationId' })
  application!: Application;

  @Column({ type: 'int' })
  applicationId!: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'reviewerId' })
  reviewer!: User;

  @Column({ type: 'int' })
  reviewerId!: number;

  @Column({ type: 'varchar', length: 20 })
  action!: string;

  @Column({ type: 'text', nullable: true })
  comment!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
