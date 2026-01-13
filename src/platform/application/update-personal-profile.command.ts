import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { EntityManager, OptimisticLockVersionMismatchError } from 'typeorm';

import { IBaseUseCase, BaseType } from '../../common/application/base-type';
import { DomainCommand, DomainEvent } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { IUnitOfWork } from '../../common/application/unit-of-work';
import { IEventPublisher } from '../../common/application/event-publisher';

import { UpdateUserProfileRepo } from '../infrastructure/update-user-profile.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';

// Command Payload
export type UpdatePersonalProfileCommandPayload = {
  userId: string;
  version: number;
  phone?: string;
  nickName?: string;
  avatarUrl?: string;
};

// Command DTO
export class UpdatePersonalProfileCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'command';
    name: DomainCommand.User_UpdateProfile;
  };
  payload: UpdatePersonalProfileCommandPayload;
}

// Event Payload
export type UserProfileUpdatedEventPayload = {
  userId: string;
  nickName?: string;
  version: number;
  profile?: {
    phone?: string;
    avatarUrl?: string;
  };
};

// Event DTO
export class UserProfileUpdatedEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'event';
    name: DomainEvent.User_ProfileUpdated;
    eventId: string;
  };
  payload: UserProfileUpdatedEventPayload;
}

// Result Payload
export type UpdatePersonalProfileResultPayload = {
  userId: string;
  nickName?: string;
  version: number;
  profile?: {
    phone?: string;
    avatarUrl?: string;
  };
};

// Result DTO
export class UpdatePersonalProfileResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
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
    private readonly unitOfWork: IUnitOfWork,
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
            profile: {
              phone,
              avatarUrl,
            },
          },
          manager,
        );

        if (!user) {
          throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
        }

        const event: UserProfileUpdatedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: new Date().toISOString(),
            type: 'event',
            name: DomainEvent.User_ProfileUpdated,
            eventId: randomUUID(),
          },
          payload: {
            userId: user.id,
            nickName: user.nickName,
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
          timestamp: new Date().toISOString(),
          type: 'result',
          executionTimeMs,
          code: ReturnCode.Success,
        },
        payload: {
          userId: user.id,
          nickName: user.nickName,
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
