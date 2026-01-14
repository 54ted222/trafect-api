import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MerchantPartnerEntity } from './entity/merchant-partner.entity';
import { MerchantPartner } from '../domain/merchant.model';

@Injectable()
export class FindMerchantPartnerRepo {
  constructor(
    @InjectRepository(MerchantPartnerEntity)
    private readonly partnerRepo: Repository<MerchantPartnerEntity>,
  ) {}

  async findPartner(merchantId: string, userId: string): Promise<MerchantPartner | null> {
    const entity = await this.partnerRepo.findOne({ where: { merchantId, userId } });
    if (!entity) {
      return null;
    }
    return this.toModel(entity);
  }

  private toModel(entity: MerchantPartnerEntity): MerchantPartner {
    return {
      merchantId: entity.merchantId,
      userId: entity.userId,
      roles: entity.roles,
    };
  }
}
