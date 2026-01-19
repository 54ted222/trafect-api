import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { EntityManager } from 'typeorm';

import { AppendPlatformEventStoreService } from '../../event-store/application/append-platform-event-store.service';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainCommand, DomainEvent, StreamType } from '../../../common/application/domain-enum';
import { IEventPublisher } from '../../../common/application/event-publisher';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { UnitOfWork } from '../../../common/application/unit-of-work';
import { ResultMetadataDto } from '../../../common/entrypoint/result-metadata.dto';
import { JwtTokenService } from './jwt-token.service';
import { FindTokenModelByUserIdRepo } from '../infrastructure/find-token-model-by-user-id.repo';
import { RevokeTokenModelsRepo } from '../infrastructure/revoke-token-models.repo';

// Command Payload
export type SignOutCommandPayload = {
  refreshToken: string;
  device?: string;
  userId?: number;
};

// Command DTO
export class SignOutCommandDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
    type: 'command';
    name: DomainCommand.User_SignOut;
  };
  payload: SignOutCommandPayload;
}

// Event Payload
export type UserSignedOutEventPayload = {
  userId: number;
  device: string;
  revokedCount: number;
};

// Event DTO
export class UserSignedOutEventDto implements BaseType {
  metadata: {
    requestId: string;
    type: 'event';
    name: DomainEvent.User_SignedOut;
    uuid: string;
    idempotencyKey?: string;
    streamType: StreamType;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    occurredAt: Date;
  };
  payload: UserSignedOutEventPayload;
}

// Result Payload
export type SignOutResultPayload = {
  userId: number;
  device: string;
  revokedCount: number;
};

export class SignOutResultPayloadDto implements SignOutResultPayload {
  @ApiProperty({ example: 1 })
  userId: number;

  @ApiProperty({ example: 'web' })
  device: string;

  @ApiProperty({ example: 1 })
  revokedCount: number;
}

// Result DTO
export class SignOutResultDto implements BaseType {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: SignOutResultPayloadDto })
  payload: SignOutResultPayloadDto;
}

@Injectable()
export class SignOutCommand implements IBaseUseCase {
  constructor(
    private readonly jwtTokenService: JwtTokenService,
    private readonly findTokenModelByUserIdRepo: FindTokenModelByUserIdRepo,
    private readonly revokeTokenModelsRepo: RevokeTokenModelsRepo,
    private readonly appendPlatformEventStoreService: AppendPlatformEventStoreService,
    private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: SignOutCommandDto): Promise<SignOutResultDto> {
    const startTime = Date.now();

    try {
      const payload = await this.jwtTokenService.verifyToken(
        command.payload.refreshToken,
        'refresh',
        command.payload.device,
      );

      if (command.payload.userId && payload.userId !== command.payload.userId) {
        throw oops('Unauthorized', ReturnCode.ClientError, 401);
      }

      const device = command.payload.device ?? payload.device;

      const { revokedCount, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const session = await this.findTokenModelByUserIdRepo.findByUserId(payload.userId, device, manager);
        if (!session || session.reflashToken !== command.payload.refreshToken) {
          throw oops('Session 無效', ReturnCode.UserInvalidCredentials, 401);
        }
        if (session.revokedAt || session.expiresAt <= new Date()) {
          throw oops('Session 已過期', ReturnCode.UserInvalidCredentials, 401);
        }

        const revokedCount = await this.revokeTokenModelsRepo.revoke({ userId: payload.userId, device }, manager);
        if (revokedCount <= 0) {
          throw oops('Session 無效', ReturnCode.UserInvalidCredentials, 401);
        }

        const occurredAt = new Date();
        const event: UserSignedOutEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_SignedOut,
            uuid: randomUUID(),
            streamType: StreamType.User,
            streamId: String(payload.userId),
            version: 0,
            correlationId: command.metadata.correlationId ?? command.metadata.requestId,
            causationId: command.metadata.causationId ?? command.metadata.requestId,
            occurredAt,
          },
          payload: {
            userId: payload.userId,
            device,
            revokedCount,
          },
        };

        const savedEvent = await this.appendPlatformEventStoreService.append(event, manager);
        return { revokedCount, event: savedEvent };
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
          userId: payload.userId,
          device,
          revokedCount,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('登出失敗', ReturnCode.ServerError, 500);
    }
  }
}
