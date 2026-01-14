import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { BaseType, IBaseUseCase } from '../../common/application/base-type';
import { DomainCommand, DomainEvent } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { IUnitOfWork } from '../../common/application/unit-of-work';
import { IEventPublisher } from '../../common/application/event-publisher';

import { CreateMerchantRepo } from '../infrastructure/create-merchant.repo';
import { CreateMerchantPartnerRepo } from '../infrastructure/create-merchant-partner.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { MerchantInfo, MerchantPartnerRole, MerchantStatus } from '../domain/merchant.model';

export type CreateMerchantCommandPayload = {
  userId: number;
  name: string;
  description?: string;
  info: MerchantInfo;
};

export class CreateMerchantCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'command';
    name: DomainCommand.Merchant_Create;
  };
  payload: CreateMerchantCommandPayload;
}

export type MerchantCreatedEventPayload = {
  merchantId: number;
  ownerId: number;
  name: string;
  status: MerchantStatus;
};

export class MerchantCreatedEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'event';
    name: DomainEvent.Merchant_Created;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
  };
  payload: MerchantCreatedEventPayload;
}

export type CreateMerchantResultPayload = {
  merchantId: number;
  ownerId: number;
  name: string;
  status: MerchantStatus;
};

export class CreateMerchantResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: CreateMerchantResultPayload;
}

@Injectable()
export class CreateMerchantCommand implements IBaseUseCase {
  constructor(
    private readonly createMerchantRepo: CreateMerchantRepo,
    private readonly createMerchantPartnerRepo: CreateMerchantPartnerRepo,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: CreateMerchantCommandDto): Promise<CreateMerchantResultDto> {
    const startTime = Date.now();

    try {
      const { userId, name, description, info } = command.payload;
      const { merchant, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const merchant = await this.createMerchantRepo.create(
          {
            ownerId: userId,
            name,
            description,
            info,
          },
          manager,
        );

        await this.createMerchantPartnerRepo.create(
          {
            merchantId: merchant.id,
            userId,
            roles: [MerchantPartnerRole.Owner],
          },
          manager,
        );

        const createdAt = new Date();
        const event: MerchantCreatedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: createdAt,
            type: 'event',
            name: DomainEvent.Merchant_Created,
            uuid: randomUUID(),
            streamType: 'Merchant',
            streamId: String(merchant.id),
            version: merchant.version,
            correlationId: command.metadata.requestId,
            createdAt,
          },
          payload: {
            merchantId: merchant.id,
            ownerId: merchant.ownerId,
            name: merchant.name,
            status: merchant.status,
          },
        };

        await this.createPlatformEventStoreRepo.create(event, manager);

        return { merchant, event };
      });

      await this.eventPublisher.publishOne(event);

      const executionTimeMs = Date.now() - startTime;
      return {
        metadata: {
          requestId: command.metadata.requestId,
          timestamp: new Date(),
          type: 'result',
          executionTimeMs,
          code: ReturnCode.Success,
        },
        payload: {
          merchantId: merchant.id,
          ownerId: merchant.ownerId,
          name: merchant.name,
          status: merchant.status,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('建立商戶失敗', ReturnCode.ServerError, 500);
    }
  }
}
