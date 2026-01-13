import { Injectable } from '@nestjs/common';

import { IBaseUseCase, BaseType } from '../../common/application/base-type';
import { DomainQuery } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';

import { FindUserByIdRepo } from '../infrastructure/find-user-by-id.repo';

// Query Payload
export type GetPersonalProfileQueryPayload = {
  userId: string;
};

// Query DTO
export class GetPersonalProfileQueryDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'query';
    name: DomainQuery.User_Profile;
  };
  payload: GetPersonalProfileQueryPayload;
}

// Result Payload
export type GetPersonalProfileResultPayload = {
  userId: string;
  email: string;
  nickName?: string;
  version: number;
  profile?: {
    phone?: string;
    avatarUrl?: string;
  };
  status: string;
};

// Result DTO
export class GetPersonalProfileResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: GetPersonalProfileResultPayload;
}

@Injectable()
export class GetPersonalProfileQuery implements IBaseUseCase {
  constructor(private readonly findUserByIdRepo: FindUserByIdRepo) {}

  async execute(query: GetPersonalProfileQueryDto): Promise<GetPersonalProfileResultDto> {
    const startTime = Date.now();

    try {
      const user = await this.findUserByIdRepo.findById(query.payload.userId);
      if (!user) {
        throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
      }

      const executionTimeMs = Date.now() - startTime;
      return {
        metadata: {
          requestId: query.metadata.requestId,
          timestamp: new Date().toISOString(),
          type: 'result',
          executionTimeMs,
          code: ReturnCode.Success,
        },
        payload: {
          userId: user.id,
          email: user.email,
          nickName: user.nickName,
          version: user.version,
          profile: user.profile,
          status: user.status,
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
