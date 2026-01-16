import { DomainEvent } from '../../../common/application/domain-enum';

export interface PlatformEventStoreModel {
  id: number;
  uuid: string;
  name: DomainEvent;
  streamType: string;
  streamId: string;
  version: number;
  idempotencyKey?: string | null;
  correlationId?: string | null;
  causationId?: string | null;

  metadata: any;
  payload: any;

  occurredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
