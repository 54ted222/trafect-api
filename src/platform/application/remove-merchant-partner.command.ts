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
import { FindMerchantPartnerRepo } from '../infrastructure/find-merchant-partner.repo';
import { RemoveMerchantPartnerRepo } from '../infrastructure/remove-merchant-partner.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { MerchantPartnerRole } from '../domain/merchant.model';

export type RemoveMerchantPartnerCommandPayload = {
  userId: number;
  merchantId: number;
  partnerUserId: number;
};

export class RemoveMerchantPartnerCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'command';
    name: DomainCommand.Merchant_RemovePartner;
  };
  payload: RemoveMerchantPartnerCommandPayload;
}

export type MerchantPartnerRemovedEventPayload = {
  merchantId: number;
  partnerUserId: number;
};

export class MerchantPartnerRemovedEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'event';
    name: DomainEvent.Merchant_PartnerRemoved;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
  };
  payload: MerchantPartnerRemovedEventPayload;
}

export type RemoveMerchantPartnerResultPayload = {
  merchantId: number;
  partnerUserId: number;
};

export class RemoveMerchantPartnerResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: RemoveMerchantPartnerResultPayload;
}

@Injectable()
export class RemoveMerchantPartnerCommand implements IBaseUseCase {
  constructor(
    private readonly findMerchantByIdRepo: FindMerchantByIdRepo,
    private readonly findMerchantPartnerRepo: FindMerchantPartnerRepo,
    private readonly removeMerchantPartnerRepo: RemoveMerchantPartnerRepo,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: RemoveMerchantPartnerCommandDto): Promise<RemoveMerchantPartnerResultDto> {
    const startTime = Date.now();

    try {
      const merchant = await this.findMerchantByIdRepo.findById(command.payload.merchantId);
      if (!merchant) {
        throw oops('商戶不存在', ReturnCode.MerchantNotFound, 404);
      }
      if (merchant.ownerId !== command.payload.userId) {
        throw oops('無權限移除夥伴', ReturnCode.MerchantOwnerRequired, 403);
      }
      if (command.payload.partnerUserId === merchant.ownerId) {
        throw oops('無法移除擁有者', ReturnCode.MerchantOwnerRequired, 400);
      }

      const partner = await this.findMerchantPartnerRepo.findPartner(
        command.payload.merchantId,
        command.payload.partnerUserId,
      );
      if (!partner) {
        throw oops('夥伴不存在', ReturnCode.MerchantPartnerNotFound, 404);
      }
      if (partner.roles.includes(MerchantPartnerRole.Owner)) {
        throw oops('無法移除擁有者', ReturnCode.MerchantOwnerRequired, 400);
      }

      const { event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const removed = await this.removeMerchantPartnerRepo.removePartner(
          command.payload.merchantId,
          command.payload.partnerUserId,
          manager,
        );
        if (!removed) {
          throw oops('夥伴不存在', ReturnCode.MerchantPartnerNotFound, 404);
        }

        const createdAt = new Date();
        const event: MerchantPartnerRemovedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: createdAt,
            type: 'event',
            name: DomainEvent.Merchant_PartnerRemoved,
            uuid: randomUUID(),
            streamType: 'Merchant',
            streamId: String(merchant.id),
            version: merchant.version,
            correlationId: command.metadata.requestId,
            createdAt,
          },
          payload: {
            merchantId: command.payload.merchantId,
            partnerUserId: command.payload.partnerUserId,
          },
        };

        await this.createPlatformEventStoreRepo.create(event, manager);

        return { event };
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
          merchantId: command.payload.merchantId,
          partnerUserId: command.payload.partnerUserId,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('移除商戶夥伴失敗', ReturnCode.ServerError, 500);
    }
  }
}
