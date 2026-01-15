import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { TokenModel } from '../../domain/token.model';

@Entity({ name: 'Tokens' })
@Index('uk_Token_userId', ['userId', 'device'], { unique: true })
@Index('idx_Token_expiresAt', ['expiresAt'], { where: '"revokedAt" IS NOT NULL' })
export class TokenEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'text' })
  reflashToken: string;

  @Column({ type: 'text' })
  device: string;

  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ name: 'revokedAt', type: 'timestamptz', nullable: true })
  revokedAt?: Date | null;

  @Column({ name: 'expiresAt', type: 'timestamptz' })
  expiresAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @CreateDateColumn({ name: 'createdAt' })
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
