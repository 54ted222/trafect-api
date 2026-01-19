import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { FindUserByEmailRepo } from '../../user/infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from '../../user/infrastructure/create-user.repo';
import { AppendPlatformEventStoreService } from '../../event-store/application/append-platform-event-store.service';
import { UserPassword } from '../../user/domain/password.value';
import { ValueSecurity } from '../../user/domain/value-protection.value';
import { ProfileSecurityService } from '../../user/application/profile-security.service';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainCommand, DomainEvent, StreamType } from '../../../common/application/domain-enum';
import { IEventPublisher } from '../../../common/application/event-publisher';
import { isException, oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { UnitOfWork } from '../../../common/application/unit-of-work';
import { ResultMetadataDto } from '../../../common/entrypoint/result-metadata.dto';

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
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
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

    type: 'event';
    name: DomainEvent.User_Registered;
    uuid: string;
    idempotencyKey?: string;
    streamType: StreamType;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    occurredAt: Date;
  };
  payload: UserRegisteredEventPayload;
}

// Result Payload
export type RegisterResultPayload = {
  userId: number;
  email: string;
};

export class RegisterResultPayloadDto implements RegisterResultPayload {
  @ApiProperty({ example: 1 })
  userId: number;

  @ApiProperty({ example: 'user@example.com' })
  email: string;
}

// Result DTO
export class RegisterResultDto implements BaseType {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: RegisterResultPayloadDto })
  payload: RegisterResultPayloadDto;
}

@Injectable()
export class RegisterUserCommand implements IBaseUseCase {
  constructor(
    private readonly findUserByEmailRepo: FindUserByEmailRepo,
    private readonly createUserRepo: CreateUserRepo,
    private readonly appendPlatformEventStoreService: AppendPlatformEventStoreService,
    private readonly unitOfWork: UnitOfWork,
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
        const key = ValueSecurity.generateKey();
        const encryptedProfile = await ProfileSecurityService.encryptProfile(key, {
          phone: command.payload.phone,
        });

        // 創建用戶
        const user = await this.createUserRepo.create(
          {
            password: hashedPassword.value,
            email: command.payload.email,
            profile: encryptedProfile,
            key,
            nickName: command.payload.nickName,
            avatarUrl: command.payload.avatarUrl,
          },
          manager,
        );

        // 4. 創建領域事件
        const occurredAt = new Date();
        const event: UserRegisteredEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_Registered,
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
            email: user.email,
          },
        };
        const savedEvent = await this.appendPlatformEventStoreService.append(event, manager);

        return { user, event: savedEvent };
      });

      // 5. 發佈事件
      await this.eventPublisher.publishOne(event);

      // 6. 返回結果
      const executionTimeMs = Date.now() - startTime;
      return {
        metadata: {
          type: 'result',
          code: ReturnCode.Success,
          occurredAt: new Date(),
          requestId: command.metadata.requestId,
          correlationId: command.metadata.correlationId ?? command.metadata.requestId,
          causationId: command.metadata.causationId ?? command.metadata.requestId,
          executionTimeMs,
        },
        payload: {
          userId: user.id,
          email: user.email,
        },
      };
    } catch (error) {
      if (isException(error)) throw error;
      throw oops('註冊失敗', ReturnCode.ServerError, 500).withCause(error);
    }
  }
}
