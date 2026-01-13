import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { UserAuth, UserProfile, UserStatus } from '../../domain/user.model';

@Entity({ name: 'users' })
@Index('users_email_idx', ['email'], { unique: true })
@Index('users_status_idx', ['status'])
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ type: 'jsonb' })
  auth: UserAuth;

  @Column({ type: 'jsonb', nullable: true })
  profile?: UserProfile;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.Active })
  status: UserStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
