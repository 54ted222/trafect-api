import { Injectable } from '@nestjs/common';

import { CreateAccessTokenService } from './create-access-token.service';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainCommand } from '../../../common/application/domain-enum';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';

// Command Payload
export type RefreshTokenCommandPayload = {
  refreshToken: string;
  device?: string;
};

// Command DTO
export class RefreshTokenCommandDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
    type: 'command';
    name: DomainCommand.User_RefreshToken;
  };
  payload: RefreshTokenCommandPayload;
}

// Result Payload
export type RefreshTokenResultPayload = {
  accessToken: string;
};

// Result DTO
export class RefreshTokenResultDto implements BaseType {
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
  payload: RefreshTokenResultPayload;
}

@Injectable()
export class RefreshTokenCommand implements IBaseUseCase {
  constructor(private readonly createAccessTokenService: CreateAccessTokenService) {}

  async execute(command: RefreshTokenCommandDto): Promise<RefreshTokenResultDto> {
    const startTime = Date.now();

    try {
      const accessToken = await this.createAccessTokenService.execute(
        command.payload.refreshToken,
        command.payload.device,
      );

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
          accessToken,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('刷新 Token 失敗', ReturnCode.ServerError, 500);
    }
  }
}
