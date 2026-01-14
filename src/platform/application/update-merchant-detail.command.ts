import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { BaseType, IBaseUseCase } from '../../common/application/base-type';
import { DomainCommand, DomainEvent } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { IUnitOfWork } from '../../common/application/unit-of-work';
import { IEventPublisher } from '../../common/application/event-publisher';

import { FindMerchantByIdRepo } from '../infrastructure/find-merchant-by-id.repo';
import { UpdateMerchantRepo } from '../infrastructure/update-merchant.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { MerchantStatus } from '../domain/merchant.model';

export type UpdateMerchantDetailCommandPayload = {
  userId: number;
  merchantId: number;
  name?: string;
  description?: string;
};

export class UpdateMerchantDetailCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'command';
    name: DomainCommand.Merchant_UpdateDetail;
  };
  payload: UpdateMerchantDetailCommandPayload;
}

export type MerchantDetailUpdatedEventPayload = {
  merchantId: number;
  ownerId: number;
  name: string;
  description?: string;
  status: MerchantStatus;
};

export class MerchantDetailUpdatedEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'event';
    name: DomainEvent.Merchant_DetailUpdated;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
  };
  payload: MerchantDetailUpdatedEventPayload;
}

export type UpdateMerchantDetailResultPayload = {
  merchantId: number;
  name: string;
  description?: string;
  status: MerchantStatus;
  version: number;
};

export class UpdateMerchantDetailResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: UpdateMerchantDetailResultPayload;
}

@Injectable()
export class UpdateMerchantDetailCommand implements IBaseUseCase {
  constructor(
    private readonly findMerchantByIdRepo: FindMerchantByIdRepo,
    private readonly updateMerchantRepo: UpdateMerchantRepo,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: UpdateMerchantDetailCommandDto): Promise<UpdateMerchantDetailResultDto> {
    const startTime = Date.now();

    try {
      const { name, description } = command.payload;
      if (name === undefined && description === undefined) {
        throw oops('沒有可更新的商戶資訊', ReturnCode.ClientError, 400);
      }

      const merchant = await this.findMerchantByIdRepo.findById(command.payload.merchantId);
      if (!merchant) {
        throw oops('商戶不存在', ReturnCode.MerchantNotFound, 404);
      }
      if (merchant.ownerId !== command.payload.userId) {
        throw oops('無權限更新商戶', ReturnCode.MerchantOwnerRequired, 403);
      }

      const { updatedMerchant, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const updatedMerchant = await this.updateMerchantRepo.updateDetail(
          {
            merchantId: command.payload.merchantId,
            name,
            description,
          },
          manager,
        );

        if (!updatedMerchant) {
          throw oops('商戶不存在', ReturnCode.MerchantNotFound, 404);
        }

        const createdAt = new Date();
        const event: MerchantDetailUpdatedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: createdAt,
            type: 'event',
            name: DomainEvent.Merchant_DetailUpdated,
            uuid: randomUUID(),
            streamType: 'Merchant',
            streamId: String(updatedMerchant.id),
            version: updatedMerchant.version,
            correlationId: command.metadata.requestId,
            createdAt,
          },
          payload: {
            merchantId: updatedMerchant.id,
            ownerId: updatedMerchant.ownerId,
            name: updatedMerchant.name,
            description: updatedMerchant.description,
            status: updatedMerchant.status,
          },
        };

        await this.createPlatformEventStoreRepo.create(event, manager);

        return { updatedMerchant, event };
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
          merchantId: updatedMerchant.id,
          name: updatedMerchant.name,
          description: updatedMerchant.description,
          status: updatedMerchant.status,
          version: updatedMerchant.version,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('更新商戶資訊失敗', ReturnCode.ServerError, 500);
    }
  }
}
