import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { DomainEvent } from '../../../common/application/domain-enum';

@Entity({ name: 'platform_event_store' })
@Index('platform_event_store_event_name_idx', ['eventName'])
@Index('platform_event_store_event_timestamp_idx', ['eventTimestamp'])
@Index('platform_event_store_created_at_idx', ['createdAt'])
export class PlatformEventStoreEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'request_id' })
  requestId: string;

  @Column({ name: 'event_id', unique: true })
  eventId: string;

  @Column({ name: 'event_name', type: 'enum', enum: DomainEvent })
  eventName: DomainEvent;

  @Column({ name: 'event_timestamp', type: 'timestamptz' })
  eventTimestamp: Date;

  @Column({ type: 'jsonb' })
  payload: unknown;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
