import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { EntityManager, OptimisticLockVersionMismatchError } from 'typeorm';

import { UpdateUserProfileRepo } from '../infrastructure/update-user-profile.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainCommand, DomainEvent } from '../../../common/application/domain-enum';
import { IEventPublisher } from '../../../common/application/event-publisher';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { UnitOfWork } from '../../../common/application/unit-of-work';

// Command Payload
export type UpdatePersonalProfileCommandPayload = {
  userId: number;
  version: number;
  phone?: string;
  nickName?: string;
  avatarUrl?: string;
};

// Command DTO
export class UpdatePersonalProfileCommandDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    type: 'command';
    name: DomainCommand.User_UpdateProfile;
  };
  payload: UpdatePersonalProfileCommandPayload;
}

// Event Payload
export type UserProfileUpdatedEventPayload = {
  userId: number;
  nickName?: string;
  avatarUrl?: string;
  version: number;
  profile?: {
    phone?: string;
  };
};

// Event DTO
export class UserProfileUpdatedEventDto implements BaseType {
  metadata: {
    requestId: string;
    type: 'event';
    name: DomainEvent.User_ProfileUpdated;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    occurredAt: Date;
  };
  payload: UserProfileUpdatedEventPayload;
}

// Result Payload
export type UpdatePersonalProfileResultPayload = {
  userId: number;
  nickName?: string;
  avatarUrl?: string;
  version: number;
  profile?: {
    phone?: string;
  };
};

// Result DTO
export class UpdatePersonalProfileResultDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: UpdatePersonalProfileResultPayload;
}

@Injectable()
export class UpdatePersonalProfileCommand implements IBaseUseCase {
  constructor(
    private readonly updateUserProfileRepo: UpdateUserProfileRepo,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: UpdatePersonalProfileCommandDto): Promise<UpdatePersonalProfileResultDto> {
    const startTime = Date.now();

    try {
      const { phone, nickName, avatarUrl, version } = command.payload;
      if (phone === undefined && nickName === undefined && avatarUrl === undefined) {
        throw oops('沒有可更新的個人檔案', ReturnCode.ClientError, 400);
      }

      const { user, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const user = await this.updateUserProfileRepo.updateProfile(
          {
            userId: command.payload.userId,
            version,
            nickName,
            avatarUrl,
            profile: {
              phone,
            },
          },
          manager,
        );

        if (!user) {
          throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
        }

        const occurredAt = new Date();
        const event: UserProfileUpdatedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_ProfileUpdated,
            uuid: randomUUID(),
            streamType: 'User',
            streamId: String(user.id),
            version: user.version,
            correlationId: command.metadata.requestId,
            occurredAt,
          },
          payload: {
            userId: user.id,
            nickName: user.nickName,
            avatarUrl: user.avatarUrl,
            version: user.version,
            profile: user.profile,
          },
        };

        await this.createPlatformEventStoreRepo.create(event, manager);

        return { user, event };
      });

      await this.eventPublisher.publishOne(event);

      const executionTimeMs = Date.now() - startTime;
      return {
        metadata: {
          requestId: command.metadata.requestId,
          occurredAt: new Date(),
          type: 'result',
          executionTimeMs,
          code: ReturnCode.Success,
        },
        payload: {
          userId: user.id,
          nickName: user.nickName,
          avatarUrl: user.avatarUrl,
          version: user.version,
          profile: user.profile,
        },
      };
    } catch (error) {
      if (error instanceof OptimisticLockVersionMismatchError) {
        throw oops('資料已更新，請重新載入', ReturnCode.ClientError, 409);
      }
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('更新個人檔案失敗', ReturnCode.ServerError, 500);
    }
  }
}
