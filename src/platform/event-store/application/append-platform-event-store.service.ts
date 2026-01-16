import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  CreatePlatformEventStoreInput,
  CreatePlatformEventStoreRepo,
} from '../infrastructure/create-platform-event-store.repo';
import { UpdatePlatformStreamHeadRepo } from '../infrastructure/update-platform-stream-head.repo';

@Injectable()
export class AppendPlatformEventStoreService {
  constructor(
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly updatePlatformStreamHeadRepo: UpdatePlatformStreamHeadRepo,
  ) {}

  async append<T extends CreatePlatformEventStoreInput>(event: T, manager: EntityManager): Promise<T> {
    const nextVersion = await this.updatePlatformStreamHeadRepo.getNextVersion(
      {
        streamType: event.metadata.streamType,
        streamId: event.metadata.streamId,
      },
      manager,
    );

    const updatedEvent = {
      ...event,
      metadata: { ...event.metadata, version: nextVersion },
    } as T;

    await this.createPlatformEventStoreRepo.create(updatedEvent, manager);
    return updatedEvent;
  }
}
