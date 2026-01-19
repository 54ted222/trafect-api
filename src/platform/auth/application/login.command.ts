import { Injectable } from '@nestjs/common';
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
  metadata: {
    requestId: string;
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: LoginResultPayload;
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
