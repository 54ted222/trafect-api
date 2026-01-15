import { Check, Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { DomainEvent } from '../../../../common/application/domain-enum';

@Entity({ name: 'PlatformEventStore' })
@Check('chk_PlatformEventStore_version', '"version" >= 1')
@Index('uk_PlatformEventStore_streamType_streamId_version', ['streamType', 'streamId', 'version'], { unique: true })
@Index('uk_PlatformEventStore_streamType_streamId_idempotencyKey', ['streamType', 'streamId', 'idempotencyKey'], {
  unique: true,
  where: '"idempotencyKey" IS NOT NULL',
})
@Index('idx_PlatformEventStore_createdAt', ['createdAt'])
@Index('idx_PlatformEventStore_occurredAt', ['occurredAt'])
@Index('idx_PlatformEventStore_correlationId_id', ['correlationId', 'id'], {
  where: '"correlationId" IS NOT NULL',
})
export class PlatformEventStoreEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @Column({ type: 'text', nullable: true })
  idempotencyKey?: string | null;

  @Column({ type: 'varchar' })
  name: DomainEvent;

  @Column({ type: 'varchar' })
  streamType: string;

  @Column({ type: 'text' })
  streamId: string;

  @Column({ type: 'bigint' })
  version: number;

  @Column({ type: 'uuid', nullable: true })
  correlationId?: string | null;

  @Column({ type: 'uuid', nullable: true })
  causationId?: string | null;

  @Column({ type: 'jsonb' })
  metadata: unknown;

  @Column({ type: 'jsonb' })
  payload: unknown;

  @Column({ name: 'occurredAt', type: 'timestamptz' })
  occurredAt: Date;

  @Column({ name: 'createdAt', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
