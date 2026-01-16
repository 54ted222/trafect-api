import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { TokenModel } from '../../domain/token.model';

@Entity({ name: 'token' })
@Index('uk__token__user_id__device', ['userId', 'device'], { unique: true })
@Index('pidx__token__expires_at__revoked_at', ['expiresAt'], { where: '"revoked_at" IS NOT NULL' })
export class TokenEntity {
  @PrimaryGeneratedColumn('increment', { name: 'id', primaryKeyConstraintName: 'pk__token__id' })
  id: number;

  @Column({ name: 'reflash_token', type: 'text' })
  reflashToken: string;

  @Column({ name: 'device', type: 'text' })
  device: string;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @Column({ name: 'payload', type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt?: Date | null;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  toModel(): TokenModel {
    return {
      id: this.id,
      reflashToken: this.reflashToken,
      userId: this.userId,

      payload: this.payload,
      device: this.device,
      revokedAt: this.revokedAt ?? undefined,
      expiresAt: this.expiresAt,
      updatedAt: this.updatedAt,
      createdAt: this.createdAt,
    };
  }
}
