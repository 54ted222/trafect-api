import { Check, Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { DomainEvent } from '../../../../common/application/domain-enum';

@Entity({ name: 'platform_event_store' })
@Check('chk__platform_event_store__version', '"version" >= 1')
@Index('uk__platform_event_store__stream_type__stream_id__version', ['streamType', 'streamId', 'version'], {
  unique: true,
})
@Index(
  'pidx__platform_event_store__stream_type__stream_id__idempotency_key',
  ['streamType', 'streamId', 'idempotencyKey'],
  { unique: true, where: '"idempotency_key" IS NOT NULL' },
)
@Index('idx__platform_event_store__created_at', ['createdAt'])
@Index('idx__platform_event_store__occurred_at', ['occurredAt'])
@Index('pidx__platform_event_store__correlation_id__id', ['correlationId', 'id'], {
  where: '"correlation_id" IS NOT NULL',
})
export class PlatformEventStoreEntity {
  @PrimaryGeneratedColumn('increment', { name: 'id', primaryKeyConstraintName: 'pk__platform_event_store__id' })
  id: number;

  @Column({ name: 'uuid', type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @Column({ name: 'idempotency_key', type: 'text', nullable: true })
  idempotencyKey?: string | null;

  @Column({ name: 'name', type: 'varchar' })
  name: DomainEvent;

  @Column({ name: 'stream_type', type: 'varchar' })
  streamType: string;

  @Column({ name: 'stream_id', type: 'text' })
  streamId: string;

  @Column({ name: 'version', type: 'bigint' })
  version: number;

  @Column({ name: 'correlation_id', type: 'uuid', nullable: true })
  correlationId?: string | null;

  @Column({ name: 'causation_id', type: 'uuid', nullable: true })
  causationId?: string | null;

  @Column({ name: 'metadata', type: 'jsonb' })
  metadata: unknown;

  @Column({ name: 'payload', type: 'jsonb' })
  payload: unknown;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt: Date;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
