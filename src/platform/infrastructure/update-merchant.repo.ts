import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { MerchantEntity } from './entity/merchant.entity';
import { MerchantModel, MerchantStatus } from '../domain/merchant.model';

export type UpdateMerchantInput = {
  merchantId: string;
  name?: string;
  description?: string;
};

@Injectable()
export class UpdateMerchantRepo {
  constructor(
    @InjectRepository(MerchantEntity)
    private readonly merchantRepo: Repository<MerchantEntity>,
  ) {}

  async updateDetail(input: UpdateMerchantInput, manager?: EntityManager): Promise<MerchantModel | null> {
    const repo = manager ? manager.getRepository(MerchantEntity) : this.merchantRepo;
    const merchant = await repo.findOne({ where: { id: input.merchantId } });
    if (!merchant) {
      return null;
    }

    let hasUpdate = false;
    if (input.name !== undefined) {
      merchant.name = input.name;
      hasUpdate = true;
    }
    if (input.description !== undefined) {
      merchant.description = input.description;
      hasUpdate = true;
    }

    if (!hasUpdate) {
      return null;
    }

    const saved = await repo.save(merchant);
    return this.toModel(saved);
  }

  async updateStatus(
    merchantId: string,
    status: MerchantStatus,
    manager?: EntityManager,
  ): Promise<MerchantModel | null> {
    const repo = manager ? manager.getRepository(MerchantEntity) : this.merchantRepo;
    const merchant = await repo.findOne({ where: { id: merchantId } });
    if (!merchant) {
      return null;
    }

    merchant.status = status;
    const saved = await repo.save(merchant);
    return this.toModel(saved);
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
