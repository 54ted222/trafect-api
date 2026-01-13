import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { DomainEvent } from '../../../common/application/domain-enum';

@Entity({ name: 'platform_event_store' })
@Index('idx_PlatformEventStore_eventName', ['eventName'])
@Index('idx_PlatformEventStore_eventTimestamp', ['eventTimestamp'])
@Index('idx_PlatformEventStore_createdAt', ['createdAt'])
export class PlatformEventStoreEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'request_id' })
  requestId: string;

  @Column({ name: 'event_name', type: 'enum', enum: DomainEvent })
  eventName: DomainEvent;

  @Column({ name: 'event_timestamp', type: 'timestamptz' })
  eventTimestamp: Date;

  @Column({ type: 'jsonb' })
  metadata: unknown;

  @Column({ type: 'jsonb' })
  payload: unknown;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
