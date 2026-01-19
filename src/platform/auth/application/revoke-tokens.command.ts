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
import { RevokeTokenModelsRepo } from '../infrastructure/revoke-token-models.repo';

// Command Payload
export type RevokeTokensCommandPayload = {
  userId: number;
};

// Command DTO
export class RevokeTokensCommandDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
    type: 'command';
    name: DomainCommand.User_RevokeTokens;
  };
  payload: RevokeTokensCommandPayload;
}

// Event Payload
export type UserTokensRevokedEventPayload = {
  userId: number;
  revokedCount: number;
};

// Event DTO
export class UserTokensRevokedEventDto implements BaseType {
  metadata: {
    requestId: string;
    type: 'event';
    name: DomainEvent.User_TokensRevoked;
    uuid: string;
    idempotencyKey?: string;
    streamType: StreamType;
    streamId: string;
    version: number;
    correlationId?: string;
    causationId?: string;
    occurredAt: Date;
  };
  payload: UserTokensRevokedEventPayload;
}

// Result Payload
export type RevokeTokensResultPayload = {
  userId: number;
  revokedCount: number;
};

export class RevokeTokensResultPayloadDto implements RevokeTokensResultPayload {
  @ApiProperty({ example: 1 })
  userId: number;

  @ApiProperty({ example: 1 })
  revokedCount: number;
}

// Result DTO
export class RevokeTokensResultDto implements BaseType {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: RevokeTokensResultPayloadDto })
  payload: RevokeTokensResultPayloadDto;
}

@Injectable()
export class RevokeTokensCommand implements IBaseUseCase {
  constructor(
    private readonly revokeTokenModelsRepo: RevokeTokenModelsRepo,
    private readonly appendPlatformEventStoreService: AppendPlatformEventStoreService,
    private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: IEventPublisher,
  ) {}

  async execute(command: RevokeTokensCommandDto): Promise<RevokeTokensResultDto> {
    const startTime = Date.now();

    try {
      const { revokedCount, event } = await this.unitOfWork.execute(async (manager: EntityManager) => {
        const revokedCount = await this.revokeTokenModelsRepo.revoke({ userId: command.payload.userId }, manager);

        const occurredAt = new Date();
        const event: UserTokensRevokedEventDto = {
          metadata: {
            requestId: command.metadata.requestId,
            type: 'event',
            name: DomainEvent.User_TokensRevoked,
            uuid: randomUUID(),
            streamType: StreamType.User,
            streamId: String(command.payload.userId),
            version: 0,
            correlationId: command.metadata.correlationId ?? command.metadata.requestId,
            causationId: command.metadata.causationId ?? command.metadata.requestId,
            occurredAt,
          },
          payload: {
            userId: command.payload.userId,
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
          userId: command.payload.userId,
          revokedCount,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('撤銷 Token 失敗', ReturnCode.ServerError, 500);
    }
  }
}
