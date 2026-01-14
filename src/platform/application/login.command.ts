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
import { IUnitOfWork } from '../../common/application/unit-of-work';
import { UserPassword } from '../domain/password.value';
import { JwtToken } from '../../common/application/jwt-token';

// Command Payload
export type LoginCommandPayload = {
  email: string;
  password: string;
};

// Command DTO
export class LoginCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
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
    timestamp: Date;
    type: 'event';
    name: DomainEvent.User_LoggedIn;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
  };
  payload: UserLoggedInEventPayload;
}

// Result DTO
export class LoginResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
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
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventPublisher: IEventPublisher,
    private readonly jwtToken: JwtToken,
  ) {}

  async execute(command: LoginCommandDto): Promise<LoginResultDto> {
    const startTime = Date.now();

    try {
      const user = await this.findUserByEmailRepo.findByEmail(command.payload.email);
      if (!user) {
        throw oops('無效的 Email', ReturnCode.UserInvalidEmail, 400);
      }

      if (!user.auth?.password) {
        throw oops('無效的密碼', ReturnCode.UserInvalidPassword, 400);
      }

      const isMatch = await UserPassword.verify(command.payload.password, user.auth.password);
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

      const event = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const createdAt = new Date();
        const event: UserLoggedInEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: createdAt,
            type: 'event',
            name: DomainEvent.User_LoggedIn,
            uuid: randomUUID(),
            streamType: 'User',
            streamId: String(user.id),
            version: user.version,
            correlationId: command.metadata.requestId,
            createdAt,
          },
          payload: {
            userId: user.id,
            email: user.email,
          },
        };

        await this.createPlatformEventStoreRepo.create(event, manager);

        return event;
      });

      await this.eventPublisher.publishOne(event);

      return {
        metadata: {
          requestId: command.metadata.requestId,
          timestamp: new Date(),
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
