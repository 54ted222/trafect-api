import { Injectable } from '@nestjs/common';

import { BaseType, IBaseUseCase, ISearchable } from '../../common/application/base-type';
import { DomainQuery } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';

import { ListMerchantByUserRepo } from '../infrastructure/list-merchant-by-user.repo';
import { MerchantPartnerRole, MerchantStatus } from '../domain/merchant.model';

export type GetMerchantListSearchable = ISearchable<{ status?: MerchantStatus }>;

export type GetMerchantListQueryPayload = {
  userId: number;
} & GetMerchantListSearchable;

export class GetMerchantListQueryDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'query';
    name: DomainQuery.Merchant_List;
  };
  payload: GetMerchantListQueryPayload;
}

export type GetMerchantListItem = {
  merchantId: number;
  ownerId: number;
  name: string;
  description?: string;
  status: MerchantStatus;
  roles: MerchantPartnerRole[];
};

export type GetMerchantListResultPayload = {
  items: GetMerchantListItem[];
};

export class GetMerchantListResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: GetMerchantListResultPayload;
}

@Injectable()
export class GetMerchantListQuery implements IBaseUseCase {
  constructor(private readonly listMerchantByUserRepo: ListMerchantByUserRepo) {}

  async execute(query: GetMerchantListQueryDto): Promise<GetMerchantListResultDto> {
    const startTime = Date.now();

    try {
      const items = await this.listMerchantByUserRepo.listByUser(query.payload.userId, [
        MerchantStatus.Active,
        MerchantStatus.Inactive,
        MerchantStatus.Banned,
      ]);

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
          items,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('查詢商戶列表失敗', ReturnCode.ServerError, 500);
    }
  }
}
