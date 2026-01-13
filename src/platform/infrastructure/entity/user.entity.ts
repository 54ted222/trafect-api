import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';
import { UserAuth, UserProfile, UserStatus } from '../../domain/user.model';

@Entity({ name: 'users' })
@Index('uk_User_email', ['email'], { unique: true })
@Index('idx_User_status', ['status'])
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ type: 'jsonb' })
  auth: UserAuth;

  @Column({ type: 'jsonb', nullable: true })
  profile?: UserProfile;

  @Column({ name: 'nick_name', type: 'varchar', nullable: true })
  nickName?: string;

  @Column({ type: 'varchar', default: UserStatus.Active })
  status: UserStatus;

  @VersionColumn({ name: 'version', type: 'int' })
  version: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
