import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MerchantEntity } from './entity/merchant.entity';
import { MerchantPartnerEntity } from './entity/merchant-partner.entity';
import { MerchantPartnerRole, MerchantStatus } from '../domain/merchant.model';

export type ListMerchantByUserItem = {
  merchantId: string;
  ownerId: string;
  name: string;
  description?: string;
  status: MerchantStatus;
  roles: MerchantPartnerRole[];
};

@Injectable()
export class ListMerchantByUserRepo {
  constructor(
    @InjectRepository(MerchantPartnerEntity)
    private readonly partnerRepo: Repository<MerchantPartnerEntity>,
  ) {}

  async listByUser(userId: string, statuses: MerchantStatus[]): Promise<ListMerchantByUserItem[]> {
    const rows = await this.partnerRepo
      .createQueryBuilder('partner')
      .innerJoin(MerchantEntity, 'merchant', 'merchant.id = partner.merchantId')
      .where('partner.userId = :userId', { userId })
      .andWhere('merchant.status IN (:...statuses)', { statuses })
      .select('merchant.id', 'merchantId')
      .addSelect('merchant.ownerId', 'ownerId')
      .addSelect('merchant.name', 'name')
      .addSelect('merchant.description', 'description')
      .addSelect('merchant.status', 'status')
      .addSelect('partner.roles', 'roles')
      .getRawMany<ListMerchantByUserItem>();

    return rows;
  }
}
