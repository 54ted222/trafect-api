import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { MerchantPartnerEntity } from './entity/merchant-partner.entity';

@Injectable()
export class RemoveMerchantPartnerRepo {
  constructor(
    @InjectRepository(MerchantPartnerEntity)
    private readonly partnerRepo: Repository<MerchantPartnerEntity>,
  ) {}

  async removePartner(merchantId: number, userId: number, manager?: EntityManager): Promise<boolean> {
    const repo = manager ? manager.getRepository(MerchantPartnerEntity) : this.partnerRepo;
    const result = await repo.delete({ merchantId, userId });
    return (result.affected ?? 0) > 0;
  }

  async removeByMerchantId(merchantId: number, manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(MerchantPartnerEntity) : this.partnerRepo;
    const result = await repo.delete({ merchantId });
    return result.affected ?? 0;
  }
}
