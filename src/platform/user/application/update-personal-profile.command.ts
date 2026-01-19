import { Injectable } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { EntityManager, OptimisticLockVersionMismatchError } from 'typeorm';

import { UpdateUserProfileRepo } from '../infrastructure/update-user-profile.repo';
import { AppendPlatformEventStoreService } from '../../event-store/application/append-platform-event-store.service';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainCommand, DomainEvent, StreamType } from '../../../common/application/domain-enum';
import { IEventPublisher } from '../../../common/application/event-publisher';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { UnitOfWork } from '../../../common/application/unit-of-work';
import { ResultMetadataDto } from '../../../common/entrypoint/result-metadata.dto';
import { ProfileSecurityService } from './profile-security.service';
import { GetUserService } from './get-user.service';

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
    correlationId?: string;
    causationId?: string;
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
    streamType: StreamType;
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

export class UpdatePersonalProfilePayloadProfileDto {
  @ApiPropertyOptional({ example: '+886912345678' })
  phone?: string;
}

export class UpdatePersonalProfileResultPayloadDto implements UpdatePersonalProfileResultPayload {
  @ApiProperty({ example: 1 })
  userId: number;

  @ApiPropertyOptional({ example: 'Ted' })
  nickName?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  avatarUrl?: string;

  @ApiProperty({ example: 1 })
  version: number;

  @ApiPropertyOptional({ type: UpdatePersonalProfilePayloadProfileDto })
  profile?: UpdatePersonalProfilePayloadProfileDto;
}

// Result DTO
export class UpdatePersonalProfileResultDto implements BaseType {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: UpdatePersonalProfileResultPayloadDto })
  payload: UpdatePersonalProfileResultPayloadDto;
}

@Injectable()
export class UpdatePersonalProfileCommand implements IBaseUseCase {
  constructor(
    private readonly updateUserProfileRepo: UpdateUserProfileRepo,
    private readonly appendPlatformEventStoreService: AppendPlatformEventStoreService,
    private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: IEventPublisher,
    private readonly getUserService: GetUserService,
  ) {}

  async execute(command: UpdatePersonalProfileCommandDto): Promise<UpdatePersonalProfileResultDto> {
    const startTime = Date.now();

    try {
      const { phone, nickName, avatarUrl, version } = command.payload;
      if (phone === undefined && nickName === undefined && avatarUrl === undefined) {
        throw oops('沒有可更新的個人檔案', ReturnCode.ClientError, 400);
      }

      const { user, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const existingUser = await this.getUserService.getUserById(command.payload.userId, manager);
        if (!existingUser) {
          throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
        }

        const encryptedProfile = await ProfileSecurityService.encryptProfile(existingUser.key, {
          phone,
        });

        const user = await this.updateUserProfileRepo.updateProfile(
          {
            userId: command.payload.userId,
            version,
            nickName,
            avatarUrl,
            profile: {
              phone: encryptedProfile?.phone,
            },
          },
          manager,
        );

        if (!user) {
          throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
        }

        const occurredAt = new Date();
        const decryptedProfile = await ProfileSecurityService.decryptProfile(user.key, user.profile);
        const event: UserProfileUpdatedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_ProfileUpdated,
            uuid: randomUUID(),
            streamType: StreamType.User,
            streamId: String(user.id),
            version: user.version,
            correlationId: command.metadata.correlationId ?? command.metadata.requestId,
            causationId: command.metadata.causationId ?? command.metadata.requestId,
            occurredAt,
          },
          payload: {
            userId: user.id,
            nickName: user.nickName,
            avatarUrl: user.avatarUrl,
            version: user.version,
            profile: decryptedProfile,
          },
        };

        const savedEvent = await this.appendPlatformEventStoreService.append(event, manager);

        return { user: { ...user, profile: decryptedProfile }, event: savedEvent };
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
          correlationId: command.metadata.correlationId ?? command.metadata.requestId,
          causationId: command.metadata.causationId ?? command.metadata.requestId,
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
