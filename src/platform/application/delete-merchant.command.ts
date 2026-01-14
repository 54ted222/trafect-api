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
import { RemoveMerchantPartnerRepo } from '../infrastructure/remove-merchant-partner.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { MerchantStatus } from '../domain/merchant.model';

export type DeleteMerchantCommandPayload = {
  userId: number;
  merchantId: number;
};

export class DeleteMerchantCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'command';
    name: DomainCommand.Merchant_Delete;
  };
  payload: DeleteMerchantCommandPayload;
}

export type MerchantDeletedEventPayload = {
  merchantId: number;
  ownerId: number;
  status: MerchantStatus;
};

export class MerchantDeletedEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'event';
    name: DomainEvent.Merchant_Deleted;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
  };
  payload: MerchantDeletedEventPayload;
}

export type DeleteMerchantResultPayload = {
  merchantId: number;
  status: MerchantStatus;
};

export class DeleteMerchantResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: DeleteMerchantResultPayload;
}

@Injectable()
export class DeleteMerchantCommand implements IBaseUseCase {
  constructor(
    private readonly findMerchantByIdRepo: FindMerchantByIdRepo,
    private readonly updateMerchantRepo: UpdateMerchantRepo,
    private readonly removeMerchantPartnerRepo: RemoveMerchantPartnerRepo,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: DeleteMerchantCommandDto): Promise<DeleteMerchantResultDto> {
    const startTime = Date.now();

    try {
      const merchant = await this.findMerchantByIdRepo.findById(command.payload.merchantId);
      if (!merchant) {
        throw oops('商戶不存在', ReturnCode.MerchantNotFound, 404);
      }
      if (merchant.ownerId !== command.payload.userId) {
        throw oops('無權限刪除商戶', ReturnCode.MerchantOwnerRequired, 403);
      }
      if (merchant.status === MerchantStatus.Deleted) {
        throw oops('商戶已刪除', ReturnCode.MerchantInvalidStatus, 400);
      }

      const { updatedMerchant, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const updatedMerchant = await this.updateMerchantRepo.updateStatus(
          command.payload.merchantId,
          MerchantStatus.Deleted,
          manager,
        );
        if (!updatedMerchant) {
          throw oops('商戶不存在', ReturnCode.MerchantNotFound, 404);
        }

        await this.removeMerchantPartnerRepo.removeByMerchantId(command.payload.merchantId, manager);

        const createdAt = new Date();
        const event: MerchantDeletedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: createdAt,
            type: 'event',
            name: DomainEvent.Merchant_Deleted,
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
          status: updatedMerchant.status,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('刪除商戶失敗', ReturnCode.ServerError, 500);
    }
  }
}
