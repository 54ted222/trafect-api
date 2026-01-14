import { Injectable } from '@nestjs/common';

import { BaseType, IBaseUseCase } from '../../common/application/base-type';
import { DomainQuery } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';

import { FindMerchantByIdRepo } from '../infrastructure/find-merchant-by-id.repo';
import { MerchantInfo, MerchantStatus } from '../domain/merchant.model';

export type GetMerchantDetailQueryPayload = {
  userId: string;
  merchantId: string;
};

export class GetMerchantDetailQueryDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'query';
    name: DomainQuery.Merchant_Detail;
  };
  payload: GetMerchantDetailQueryPayload;
}

export type GetMerchantDetailResultPayload = {
  merchantId: string;
  ownerId: string;
  name: string;
  description?: string;
  info: MerchantInfo;
  status: MerchantStatus;
  version: number;
};

export class GetMerchantDetailResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: GetMerchantDetailResultPayload;
}

@Injectable()
export class GetMerchantDetailQuery implements IBaseUseCase {
  constructor(private readonly findMerchantByIdRepo: FindMerchantByIdRepo) {}

  async execute(query: GetMerchantDetailQueryDto): Promise<GetMerchantDetailResultDto> {
    const startTime = Date.now();

    try {
      const merchant = await this.findMerchantByIdRepo.findById(query.payload.merchantId);
      if (!merchant) {
        throw oops('商戶不存在', ReturnCode.MerchantNotFound, 404);
      }

      if (merchant.ownerId !== query.payload.userId) {
        throw oops('無權限查看商戶資訊', ReturnCode.MerchantOwnerRequired, 403);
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
          merchantId: merchant.id,
          ownerId: merchant.ownerId,
          name: merchant.name,
          description: merchant.description,
          info: merchant.info,
          status: merchant.status,
          version: merchant.version,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('查詢商戶詳情失敗', ReturnCode.ServerError, 500);
    }
  }
}
