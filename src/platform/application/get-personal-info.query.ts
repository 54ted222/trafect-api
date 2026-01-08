import { Injectable } from '@nestjs/common';

import { IBaseUseCase, BaseType } from '../../common/application/base-type';
import { DomainQuery } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';

import { FindUserByIdRepo } from '../infrastructure/find-user-by-id.repo';

// Query Payload
export type GetPersonalInfoQueryPayload = {
  userId: string;
};

// Query DTO
export class GetPersonalInfoQueryDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'query';
    name: DomainQuery.User_Profile;
  };
  payload: GetPersonalInfoQueryPayload;
}

// Result Payload
export type GetPersonalInfoResultPayload = {
  userId: string;
  email: string;
  profile?: {
    phone?: string;
    nickName?: string;
    avatarUrl?: string;
  };
  status: string;
};

// Result DTO
export class GetPersonalInfoResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: GetPersonalInfoResultPayload;
}

@Injectable()
export class GetPersonalInfoQuery implements IBaseUseCase {
  constructor(private readonly findUserByIdRepo: FindUserByIdRepo) {}

  async execute(query: GetPersonalInfoQueryDto): Promise<GetPersonalInfoResultDto> {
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
          profile: user.profile,
          status: user.status,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('查詢個人資訊失敗', ReturnCode.ServerError, 500);
    }
  }
}
