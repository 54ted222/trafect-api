import { Injectable } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { GetUserService } from './get-user.service';
import { BaseType, IBaseUseCase } from '../../../common/application/base-type';
import { DomainQuery } from '../../../common/application/domain-enum';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { ResultMetadataDto } from '../../../common/entrypoint/result-metadata.dto';

// Query Payload
export type GetPersonalProfileQueryPayload = {
  userId: number;
};

// Query DTO
export class GetPersonalProfileQueryDto implements BaseType {
  metadata: {
    requestId: string;
    occurredAt: Date;
    correlationId?: string;
    causationId?: string;
    type: 'query';
    name: DomainQuery.User_Profile;
  };
  payload: GetPersonalProfileQueryPayload;
}

// Result Payload
export type GetPersonalProfileResultPayload = {
  userId: number;
  email: string;
  nickName?: string;
  avatarUrl?: string;
  isParntner: boolean;
  isMember: boolean;
  version: number;
  profile?: {
    phone?: string;
  };
  status: string;
  updatedAt: Date;
  createdAt: Date;
  deletedAt?: Date;
};

export class GetPersonalProfilePayloadProfileDto {
  @ApiPropertyOptional({ example: '+886912345678' })
  phone?: string;
}

export class GetPersonalProfileResultPayloadDto implements GetPersonalProfileResultPayload {
  @ApiProperty({ example: 1 })
  userId: number;

  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @ApiPropertyOptional({ example: 'Ted' })
  nickName?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  avatarUrl?: string;

  @ApiProperty({ example: false })
  isParntner: boolean;

  @ApiProperty({ example: true })
  isMember: boolean;

  @ApiProperty({ example: 1 })
  version: number;

  @ApiPropertyOptional({ type: GetPersonalProfilePayloadProfileDto })
  profile?: GetPersonalProfilePayloadProfileDto;

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiPropertyOptional({ example: '2024-01-01T00:00:00.000Z' })
  deletedAt?: Date;
}

// Result DTO
export class GetPersonalProfileResultDto implements BaseType {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: GetPersonalProfileResultPayloadDto })
  payload: GetPersonalProfileResultPayloadDto;
}

@Injectable()
export class GetPersonalProfileQuery implements IBaseUseCase {
  constructor(private readonly getUserService: GetUserService) {}

  async execute(query: GetPersonalProfileQueryDto): Promise<GetPersonalProfileResultDto> {
    const startTime = Date.now();

    try {
      const user = await this.getUserService.getUserById(query.payload.userId);
      if (!user) {
        throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
      }

      const executionTimeMs = Date.now() - startTime;
      return {
        metadata: {
          requestId: query.metadata.requestId,
          occurredAt: new Date(),
          correlationId: query.metadata.correlationId ?? query.metadata.requestId,
          causationId: query.metadata.causationId ?? query.metadata.requestId,
          type: 'result',
          executionTimeMs,
          code: ReturnCode.Success,
        },
        payload: {
          userId: user.id,
          email: user.email,
          nickName: user.nickName,
          avatarUrl: user.avatarUrl,
          isParntner: user.isParntner,
          isMember: user.isMember,
          version: user.version,
          profile: user.profile,
          status: user.status,
          updatedAt: user.updatedAt,
          createdAt: user.createdAt,
          deletedAt: user.deletedAt,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('查詢個人檔案失敗', ReturnCode.ServerError, 500);
    }
  }
}
