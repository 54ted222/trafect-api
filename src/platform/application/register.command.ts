import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { IBaseUseCase, BaseType } from '../../common/application/base-type';
import { DomainCommand, DomainEvent } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { IUnitOfWork } from '../../common/application/unit-of-work';

import { FindUserByEmailRepo } from '../infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from '../infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from '../infrastructure/create-platform-event-store.repo';
import { IEventPublisher } from '../../common/application/event-publisher';
import { UserPassword } from '../domain/password.value';

// Command Payload
export type RegisterCommandPayload = {
  email: string;
  password: string;
  phone?: string;
  nickName?: string;
  avatarUrl?: string;
};

// Command DTO
export class RegisterCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'command';
    name: DomainCommand.User_Register;
  };
  payload: RegisterCommandPayload;
}

// Event Payload
export type UserRegisteredEventPayload = {
  userId: number;
  email: string;
};

// Event DTO
export class UserRegisteredEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'event';
    name: DomainEvent.User_Registered;
    uuid: string;
    idempotencyKey?: string;
    streamType: string;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    createdAt: Date;
  };
  payload: UserRegisteredEventPayload;
}

// Result Payload
export type RegisterResultPayload = {
  userId: number;
  email: string;
};

// Result DTO
export class RegisterResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: Date;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: RegisterResultPayload;
}

@Injectable()
export class RegisterUserCommand implements IBaseUseCase {
  constructor(
    private readonly findUserByEmailRepo: FindUserByEmailRepo,
    private readonly createUserRepo: CreateUserRepo,
    private readonly createPlatformEventStoreRepo: CreatePlatformEventStoreRepo,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: RegisterCommandDto): Promise<RegisterResultDto> {
    const startTime = Date.now();

    try {
      // 1. 驗證 email 是否已存在
      const existingUser = await this.findUserByEmailRepo.findByEmail(command.payload.email);
      if (existingUser) {
        throw oops('Email 已被註冊', ReturnCode.UserEmailExists, 400);
      }

      // 2. 密碼加密
      const hashedPassword = await UserPassword.hash(command.payload.password);

      // 3. 在事務中創建用戶並收集事件
      const { user, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        // 創建用戶
        const user = await this.createUserRepo.create(
          {
            password: hashedPassword.value,
            email: command.payload.email,
            phone: command.payload.phone,
            nickName: command.payload.nickName,
            avatarUrl: command.payload.avatarUrl,
          },
          manager,
        );

        // 4. 發布領域事件
        const createdAt = new Date();
        const event: UserRegisteredEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: createdAt,
            type: 'event',
            name: DomainEvent.User_Registered,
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

        return { user, event };
      });

      await this.eventPublisher.publishOne(event);

      // 5. 返回結果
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
          userId: user.id,
          email: user.email,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('註冊失敗', ReturnCode.ServerError, 500);
    }
  }
}
