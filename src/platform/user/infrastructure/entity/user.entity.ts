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
import { UserAuth, UserModel, UserProfile, UserStatus } from '../../domain/user.model';

@Entity({ name: 'Users' })
@Index('uk_User_email', ['email'], { unique: true })
@Index('idx_User_status', ['status'])
export class UserEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ type: 'text', nullable: true })
  avatarUrl?: string;

  @Column({ type: 'jsonb' })
  auth: UserAuth;

  @Column({ type: 'jsonb', nullable: true })
  profile?: UserProfile;

  @Column({ type: 'boolean', default: false })
  isParntner: boolean;

  @Column({ type: 'boolean', default: false })
  isMember: boolean;

  @Column({ name: 'key', type: 'text', nullable: true })
  key?: string;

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

  toModel(): UserModel {
    return {
      id: this.id,
      email: this.email,
      avatarUrl: this.avatarUrl,
      auth: this.auth,
      profile: this.profile,
      isParntner: this.isParntner,
      isMember: this.isMember,
      key: this.key,
      nickName: this.nickName,
      status: this.status,
      version: this.version,
      updatedAt: this.updatedAt,
      createdAt: this.createdAt,
      deletedAt: this.deletedAt,
    };
  }
}
