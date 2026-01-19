import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { FindUserByEmailRepo } from '../../user/infrastructure/find-user-by-email.repo';
import { AppendPlatformEventStoreService } from '../../event-store/application/append-platform-event-store.service';
import { UserPassword } from '../../user/domain/password.value';
import { UpdateUserAuthRepo } from '../../user/infrastructure/update-user-auth.repo';
import { CreateLoginTokensService } from './create-login-tokens.service';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainCommand, DomainEvent, StreamType } from '../../../common/application/domain-enum';
import { IEventPublisher } from '../../../common/application/event-publisher';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { UnitOfWork } from '../../../common/application/unit-of-work';
import { ResultMetadataDto } from '../../../common/entrypoint/result-metadata.dto';

// Command Payload
export type LoginCommandPayload = {
  email: string;
  password: string;
  device?: string;
};

// Command DTO
export class LoginCommandDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
    type: 'command';
    name: DomainCommand.User_Login;
  };
  payload: LoginCommandPayload;
}

// Result Payload
export type LoginResultPayload = {
  userId: number;
  email: string;
  accessToken: string;
  refreshToken: string;
};

export class LoginResultPayloadDto implements LoginResultPayload {
  @ApiProperty({ example: 1 })
  userId: number;

  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @ApiProperty({ example: 'access-token' })
  accessToken: string;

  @ApiProperty({ example: 'refresh-token' })
  refreshToken: string;
}

// Event Payload
export type UserLoggedInEventPayload = {
  userId: number;
  email: string;
};

// Event DTO
export class UserLoggedInEventDto implements BaseType {
  metadata: {
    requestId: string;
    type: 'event';
    name: DomainEvent.User_LoggedIn;
    uuid: string;
    idempotencyKey?: string;
    streamType: StreamType;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    occurredAt: Date;
  };
  payload: UserLoggedInEventPayload;
}

// Result DTO
export class LoginResultDto implements BaseType {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: LoginResultPayloadDto })
  payload: LoginResultPayloadDto;
}

@Injectable()
export class LoginUserCommand implements IBaseUseCase {
  constructor(
    private readonly findUserByEmailRepo: FindUserByEmailRepo,
    private readonly appendPlatformEventStoreService: AppendPlatformEventStoreService,
    private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: IEventPublisher,
    private readonly updateUserAuthRepo: UpdateUserAuthRepo,
    private readonly createLoginTokensService: CreateLoginTokensService,
  ) {}

  async execute(command: LoginCommandDto): Promise<LoginResultDto> {
    const startTime = Date.now();

    try {
      const user = await this.findUserByEmailRepo.findByEmail(command.payload.email);
      if (!user) {
        throw oops('無效的 Email', ReturnCode.UserInvalidEmail, 400);
      }

      const storedPassword = user.auth?.provider?.password?.password;
      if (!storedPassword) {
        throw oops('無效的密碼', ReturnCode.UserInvalidPassword, 400);
      }

      const isMatch = await UserPassword.verify(command.payload.password, storedPassword);
      if (!isMatch) {
        throw oops('無效的密碼', ReturnCode.UserInvalidPassword, 400);
      }

      const executionTimeMs = Date.now() - startTime;

      const { event, tokens } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const occurredAt = new Date();
        const updatedUser = await this.updateUserAuthRepo.updateLogin(
          {
            userId: user.id,
            version: user.version,
            lastLoginAt: occurredAt,
          },
          manager,
        );

        if (!updatedUser) {
          throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
        }

        const tokens = await this.createLoginTokensService.execute(
          updatedUser.id,
          command.payload.device ?? 'web',
          manager,
        );

        const event: UserLoggedInEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_LoggedIn,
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
            email: updatedUser.email,
          },
        };

        const savedEvent = await this.appendPlatformEventStoreService.append(event, manager);

        return { event: savedEvent, tokens };
      });

      await this.eventPublisher.publishOne(event);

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
          email: user.email,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('登入失敗', ReturnCode.ServerError, 500);
    }
  }
}
