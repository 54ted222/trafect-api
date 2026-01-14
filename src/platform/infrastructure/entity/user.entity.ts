import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';
import { UserAuth, UserProfile, UserStatus } from '../../domain/user.model';

@Entity({ name: 'Users' })
@Index('uk_User_email', ['email'], { unique: true })
@Index('idx_User_status', ['status'])
export class UserEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ type: 'jsonb' })
  auth: UserAuth;

  @Column({ type: 'jsonb', nullable: true })
  profile?: UserProfile;

  @Column({ name: 'nickName', type: 'text', nullable: true })
  nickName?: string;

  @Column({ type: 'text', default: UserStatus.Active })
  status: UserStatus;

  @VersionColumn({ name: 'version', type: 'bigint' })
  version: number;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt' })
  deletedAt?: Date;
}
