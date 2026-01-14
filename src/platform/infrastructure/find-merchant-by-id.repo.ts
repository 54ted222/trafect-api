import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MerchantEntity } from './entity/merchant.entity';
import { MerchantModel } from '../domain/merchant.model';

@Injectable()
export class FindMerchantByIdRepo {
  constructor(
    @InjectRepository(MerchantEntity)
    private readonly merchantRepo: Repository<MerchantEntity>,
  ) {}

  async findById(merchantId: string): Promise<MerchantModel | null> {
    const entity = await this.merchantRepo.findOne({ where: { id: merchantId } });
    if (!entity) {
      return null;
    }
    return this.toModel(entity);
  }

  private toModel(entity: MerchantEntity): MerchantModel {
    return {
      id: entity.id,
      ownerId: entity.ownerId,
      name: entity.name,
      description: entity.description,
      info: entity.info,
      status: entity.status,
      version: entity.version,
    };
  }
}
