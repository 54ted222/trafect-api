import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { MerchantPartnerEntity } from './entity/merchant-partner.entity';
import { MerchantPartner, MerchantPartnerRole } from '../domain/merchant.model';

export type CreateMerchantPartnerInput = {
  merchantId: number;
  userId: number;
  roles: MerchantPartnerRole[];
};

@Injectable()
export class CreateMerchantPartnerRepo {
  constructor(
    @InjectRepository(MerchantPartnerEntity)
    private readonly partnerRepo: Repository<MerchantPartnerEntity>,
  ) {}

  async create(input: CreateMerchantPartnerInput, manager?: EntityManager): Promise<MerchantPartner> {
    const repo = manager ? manager.getRepository(MerchantPartnerEntity) : this.partnerRepo;
    const entity = repo.create({
      merchantId: input.merchantId,
      userId: input.userId,
      roles: input.roles,
    });

    const savedEntity = await repo.save(entity);
    return this.toModel(savedEntity);
  }

  private toModel(entity: MerchantPartnerEntity): MerchantPartner {
    return {
      merchantId: entity.merchantId,
      userId: entity.userId,
      roles: entity.roles,
    };
  }
}
