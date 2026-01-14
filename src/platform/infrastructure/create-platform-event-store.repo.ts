import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { PlatformEventStoreEntity } from './entity/platform-event-store.entity';
import { DomainEvent } from '../../common/application/domain-enum';

export type CreatePlatformEventStoreInput = {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'event';
    name: DomainEvent;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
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
    const {
      name,
      uuid,
      streamType,
      streamId,
      version,
      idempotencyKey,
      correlationId,
      causationId,
      createdAt,
      ...metadata
    } = input.metadata;

    const entity = repo.create({
      uuid,
      name,
      streamType,
      streamId,
      version,
      idempotencyKey: idempotencyKey ?? null,
      correlationId: correlationId ?? null,
      causationId: causationId ?? null,
      metadata,
      payload: input.payload,
      createdAt,
    });

    await repo.save(entity);
  }
}
