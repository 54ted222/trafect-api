import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { ClientSession } from 'mongoose';

import { IBaseUseCase, BaseType } from '../../common/application/base-type';
import { DomainCommand, DomainEvent } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { IUnitOfWork } from '../../common/application/unit-of-work';

import { FindUserByEmailRepo } from '../infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from '../infrastructure/create-user.repo';
import { CreateUserEventStoreRepo } from '../infrastructure/create-user-event-store.repo';
import { IEventPublisher } from '../../common/application/event-publisher';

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
    timestamp: string;
    type: 'command';
    name: DomainCommand.User_Register;
  };
  payload: RegisterCommandPayload;
}

// Event Payload
export type UserRegisteredEventPayload = {
  userId: string;
  email: string;
};

// Event DTO
export class UserRegisteredEventDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'event';
    name: DomainEvent.User_Registered;
    eventId: string;
  };
  payload: UserRegisteredEventPayload;
}

// Result Payload
export type RegisterResultPayload = {
  userId: string;
  email: string;
};

// Result DTO
export class RegisterResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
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
    private readonly createUserEventStoreRepo: CreateUserEventStoreRepo,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventEmitter: EventEmitter2,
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
      const hashedPassword = await bcrypt.hash(command.payload.password, 10);

      // 3. 在事務中創建用戶並收集事件
      const { user, event } = await this.unitOfWork.execute(async (session: ClientSession) => {
        // 創建用戶
        const user = await this.createUserRepo.create(
          {
            password: hashedPassword,
            email: command.payload.email,
            phone: command.payload.phone,
            nickName: command.payload.nickName,
            avatarUrl: command.payload.avatarUrl,
          },
          session,
        );

        // 4. 發布領域事件
        const event: UserRegisteredEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            timestamp: new Date().toISOString(),
            type: 'event',
            name: DomainEvent.User_Registered,
            eventId: uuidv4(),
          },
          payload: {
            userId: user.id,
            email: user.email,
          },
        };

        await this.createUserEventStoreRepo.create(event, session);

        return { user, event };
      });

      await this.eventPublisher.publishOne(event);

      // 5. 返回結果
      const executionTimeMs = Date.now() - startTime;
      return {
        metadata: {
          requestId: command.metadata.requestId,
          timestamp: new Date().toISOString(),
          type: 'result',
          executionTimeMs,
          code: ReturnCode.UserCreated,
          message: '使用者註冊成功',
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
