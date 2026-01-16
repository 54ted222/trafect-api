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

@Entity({ name: 'user' })
@Index('uk__user__email', ['email'], { unique: true })
@Index('idx__user__status', ['status'])
export class UserEntity {
  @PrimaryGeneratedColumn('increment', { name: 'id', primaryKeyConstraintName: 'pk__user__id' })
  id: number;

  @Column({ name: 'email', type: 'text' })
  email: string;

  @Column({ name: 'avatar_url', type: 'text', nullable: true })
  avatarUrl?: string;

  @Column({ name: 'auth', type: 'jsonb' })
  auth: UserAuth;

  @Column({ name: 'profile', type: 'jsonb', nullable: true })
  profile?: UserProfile;

  @Column({ name: 'is_parntner', type: 'boolean', default: false })
  isParntner: boolean;

  @Column({ name: 'is_member', type: 'boolean', default: false })
  isMember: boolean;

  @Column({ name: 'key', type: 'text', nullable: false })
  key: string;

  @Column({ name: 'nick_name', type: 'text', nullable: true })
  nickName?: string;

  @Column({ name: 'status', type: 'text', default: UserStatus.Active })
  status: UserStatus;

  @VersionColumn({ name: 'version', type: 'bigint' })
  version: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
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
