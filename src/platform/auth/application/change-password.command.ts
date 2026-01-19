import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { EntityManager, OptimisticLockVersionMismatchError } from 'typeorm';

import { FindUserByIdRepo } from '../../user/infrastructure/find-user-by-id.repo';
import { UpdateUserPasswordRepo } from '../../user/infrastructure/update-user-password.repo';
import { AppendPlatformEventStoreService } from '../../event-store/application/append-platform-event-store.service';
import { UserPassword } from '../../user/domain/password.value';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainCommand, DomainEvent, StreamType } from '../../../common/application/domain-enum';
import { IEventPublisher } from '../../../common/application/event-publisher';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { UnitOfWork } from '../../../common/application/unit-of-work';
import { ResultMetadataDto } from '../../../common/entrypoint/result-metadata.dto';

// Command Payload
export type ChangePasswordCommandPayload = {
  userId: number;
  version: number;
  oldPassword: string;
  newPassword: string;
};

// Command DTO
export class ChangePasswordCommandDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
    type: 'command';
    name: DomainCommand.User_ChangePassword;
  };
  payload: ChangePasswordCommandPayload;
}

// Event Payload
export type UserPasswordChangedEventPayload = {
  userId: number;
  version: number;
};

// Event DTO
export class UserPasswordChangedEventDto implements BaseType {
  metadata: {
    requestId: string;
    type: 'event';
    name: DomainEvent.User_PasswordChanged;
    uuid: string;
    idempotencyKey?: string;
    streamType: StreamType;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    occurredAt: Date;
  };
  payload: UserPasswordChangedEventPayload;
}

// Result Payload
export type ChangePasswordResultPayload = {
  userId: number;
  version: number;
};

export class ChangePasswordResultPayloadDto implements ChangePasswordResultPayload {
  @ApiProperty({ example: 1 })
  userId: number;

  @ApiProperty({ example: 1 })
  version: number;
}

// Result DTO
export class ChangePasswordResultDto implements BaseType {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: ChangePasswordResultPayloadDto })
  payload: ChangePasswordResultPayloadDto;
}

@Injectable()
export class ChangePasswordCommand implements IBaseUseCase {
  constructor(
    private readonly findUserByIdRepo: FindUserByIdRepo,
    private readonly updateUserPasswordRepo: UpdateUserPasswordRepo,
    private readonly appendPlatformEventStoreService: AppendPlatformEventStoreService,
    private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: ChangePasswordCommandDto): Promise<ChangePasswordResultDto> {
    const startTime = Date.now();

    try {
      const user = await this.findUserByIdRepo.findById(command.payload.userId);
      if (!user) {
        throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
      }

      const storedPassword = user.auth?.provider?.password?.password;
      if (!storedPassword) {
        throw oops('無效的密碼', ReturnCode.UserInvalidPassword, 400);
      }

      const isMatch = await UserPassword.verify(command.payload.oldPassword, storedPassword);
      if (!isMatch) {
        throw oops('無效的密碼', ReturnCode.UserInvalidPassword, 400);
      }

      const hashedPassword = await UserPassword.hash(command.payload.newPassword);

      const { updatedUser, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const updatedUser = await this.updateUserPasswordRepo.updatePassword(
          {
            userId: command.payload.userId,
            version: command.payload.version,
            password: hashedPassword.value,
          },
          manager,
        );

        if (!updatedUser) {
          throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
        }

        const occurredAt = new Date();
        const event: UserPasswordChangedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_PasswordChanged,
            uuid: randomUUID(),
            streamType: StreamType.User,
            streamId: String(updatedUser.id),
            version: updatedUser.version,
            correlationId: command.metadata.correlationId ?? command.metadata.requestId,
            causationId: command.metadata.causationId ?? command.metadata.requestId,
            occurredAt,
          },
          payload: {
            userId: updatedUser.id,
            version: updatedUser.version,
          },
        };

        const savedEvent = await this.appendPlatformEventStoreService.append(event, manager);
        return { updatedUser, event: savedEvent };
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
          userId: updatedUser.id,
          version: updatedUser.version,
        },
      };
    } catch (error) {
      if (error instanceof OptimisticLockVersionMismatchError) {
        throw oops('資料已更新，請重新載入', ReturnCode.ClientError, 409);
      }
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('變更密碼失敗', ReturnCode.ServerError, 500);
    }
  }
}
