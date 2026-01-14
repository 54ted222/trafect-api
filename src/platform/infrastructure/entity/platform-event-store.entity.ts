import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { DomainEvent } from '../../../common/application/domain-enum';

@Entity({ name: 'PlatformEventStore' })
@Index('idx_PlatformEventStore_eventName', ['eventName'])
@Index('idx_PlatformEventStore_eventTimestamp', ['eventTimestamp'])
@Index('idx_PlatformEventStore_createdAt', ['createdAt'])
export class PlatformEventStoreEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ name: 'requestId' })
  requestId: string;

  @Column({ name: 'eventName', type: 'varchar' })
  eventName: DomainEvent;

  @Column({ name: 'eventTimestamp', type: 'timestamptz' })
  eventTimestamp: Date;

  @Column({ type: 'jsonb' })
  metadata: unknown;

  @Column({ type: 'jsonb' })
  payload: unknown;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
