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
import { CreateMerchantPartnerRepo } from '../infrastructure/create-merchant-partner.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { MerchantPartnerRole } from '../domain/merchant.model';

export type AddMerchantPartnerCommandPayload = {
  userId: number;
  merchantId: number;
  partnerUserId: number;
};

export class AddMerchantPartnerCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'command';
    name: DomainCommand.Merchant_AddPartner;
  };
  payload: AddMerchantPartnerCommandPayload;
}

export type MerchantPartnerAddedEventPayload = {
  merchantId: number;
  partnerUserId: number;
  roles: MerchantPartnerRole[];
};

export class MerchantPartnerAddedEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'event';
    name: DomainEvent.Merchant_PartnerAdded;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
  };
  payload: MerchantPartnerAddedEventPayload;
}

export type AddMerchantPartnerResultPayload = {
  merchantId: number;
  partnerUserId: number;
  roles: MerchantPartnerRole[];
};

export class AddMerchantPartnerResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: AddMerchantPartnerResultPayload;
}

@Injectable()
export class AddMerchantPartnerCommand implements IBaseUseCase {
  constructor(
    private readonly findMerchantByIdRepo: FindMerchantByIdRepo,
    private readonly findMerchantPartnerRepo: FindMerchantPartnerRepo,
    private readonly createMerchantPartnerRepo: CreateMerchantPartnerRepo,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: AddMerchantPartnerCommandDto): Promise<AddMerchantPartnerResultDto> {
    const startTime = Date.now();

    try {
      const merchant = await this.findMerchantByIdRepo.findById(command.payload.merchantId);
      if (!merchant) {
        throw oops('商戶不存在', ReturnCode.MerchantNotFound, 404);
      }
      if (merchant.ownerId !== command.payload.userId) {
        throw oops('無權限新增夥伴', ReturnCode.MerchantOwnerRequired, 403);
      }

      const existingPartner = await this.findMerchantPartnerRepo.findPartner(
        command.payload.merchantId,
        command.payload.partnerUserId,
      );
      if (existingPartner) {
        throw oops('夥伴已存在', ReturnCode.MerchantPartnerExists, 400);
      }

      const { partner, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const partner = await this.createMerchantPartnerRepo.create(
          {
            merchantId: command.payload.merchantId,
            userId: command.payload.partnerUserId,
            roles: [MerchantPartnerRole.Staff],
          },
          manager,
        );

        const createdAt = new Date();
        const event: MerchantPartnerAddedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: createdAt,
            type: 'event',
            name: DomainEvent.Merchant_PartnerAdded,
            uuid: randomUUID(),
            streamType: 'Merchant',
            streamId: String(merchant.id),
            version: merchant.version,
            correlationId: command.metadata.requestId,
            createdAt,
          },
          payload: {
            merchantId: partner.merchantId,
            partnerUserId: partner.userId,
            roles: partner.roles,
          },
        };

        await this.createPlatformEventStoreRepo.create(event, manager);

        return { partner, event };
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
          merchantId: partner.merchantId,
          partnerUserId: partner.userId,
          roles: partner.roles,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('新增商戶夥伴失敗', ReturnCode.ServerError, 500);
    }
  }
}
