import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { PlatformEventStoreEntity } from './entity/platform-event-store.entity';
import { DomainEvent } from '../../common/application/domain-enum';

export type CreatePlatformEventStoreInput = {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'event';
    name: DomainEvent;
    eventId: string;
  };
  payload: unknown;
};

@Injectable()
export class CreatePlatformEventStoreRepo {
  constructor(
    @InjectRepository(PlatformEventStoreEntity)
    private readonly platformEventStoreRepo: Repository<PlatformEventStoreEntity>,
  ) {}

  async create(input: CreatePlatformEventStoreInput, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(PlatformEventStoreEntity) : this.platformEventStoreRepo;
    const entity = repo.create({
      requestId: input.metadata.requestId,
      eventId: input.metadata.eventId,
      eventName: input.metadata.name,
      eventTimestamp: new Date(input.metadata.timestamp),
      payload: input.payload,
    });

    await repo.save(entity);
  }
}
