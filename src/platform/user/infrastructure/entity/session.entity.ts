import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { SessionType } from '../../domain/session.model';

@Entity({ name: 'Sessions' })
@Index('uk_Session_sessionToken', ['sessionToken'], { unique: true })
@Index('idx_Session_userId_type_device', ['userId', 'type', 'device'])
@Index('idx_Session_expiresAt', ['expiresAt'])
export class SessionEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'text' })
  sessionToken: string;

  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'text' })
  type: SessionType;

  @Column({ type: 'text', nullable: true })
  device?: string | null;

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
}
export type SessionRecordPayload = {
  userId: string;
  device?: string;
  type: SessionType;
};
