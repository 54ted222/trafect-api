import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { IBaseUseCase, BaseType } from '../../common/application/base-type';
import { DomainCommand, DomainEvent } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';

import { FindUserByEmailRepo } from '../infrastructure/find-user-by-email.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { IEventPublisher } from '../../common/application/event-publisher';
import { UnitOfWork } from '../../common/application/unit-of-work';
import { UserPassword } from '../domain/password.value';
import { JwtToken } from '../../common/application/jwt-token';
import { UpdateUserAuthRepo } from '../infrastructure/update-user-auth.repo';

// Command Payload
export type LoginCommandPayload = {
  email: string;
  password: string;
};

// Command DTO
export class LoginCommandDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    type: 'command';
    name: DomainCommand.User_Login;
  };
  payload: LoginCommandPayload;
}

// Result Payload
export type LoginResultPayload = {
  userId: number;
  email: string;
  token: string;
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
    streamType: string;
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
    private readonly configService: ConfigService,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: IEventPublisher,
    private readonly jwtToken: JwtToken,
    private readonly updateUserAuthRepo: UpdateUserAuthRepo,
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
      const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN') ?? '1h';
      const token = await this.jwtToken.sign(
        {
          email: user.email,
          userId: user.id,
        },
        { subject: String(user.id), expiresIn },
      );

      const { event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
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

        const event: UserLoggedInEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_LoggedIn,
            uuid: randomUUID(),
            streamType: 'User',
            streamId: String(updatedUser.id),
            version: updatedUser.version,
            correlationId: command.metadata.requestId,
            occurredAt,
          },
          payload: {
            userId: updatedUser.id,
            email: updatedUser.email,
          },
        };

        await this.createPlatformEventStoreRepo.create(event, manager);

        return { event };
      });

      await this.eventPublisher.publishOne(event);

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
          email: user.email,
          token,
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
