import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { MerchantEntity } from './entity/merchant.entity';
import { MerchantInfo, MerchantModel, MerchantStatus } from '../domain/merchant.model';

export type CreateMerchantInput = {
  ownerId: number;
  name: string;
  description?: string;
  info: MerchantInfo;
  status?: MerchantStatus;
};

@Injectable()
export class CreateMerchantRepo {
  constructor(
    @InjectRepository(MerchantEntity)
    private readonly merchantRepo: Repository<MerchantEntity>,
  ) {}

  async create(input: CreateMerchantInput, manager?: EntityManager): Promise<MerchantModel> {
    const repo = manager ? manager.getRepository(MerchantEntity) : this.merchantRepo;
    const entity = repo.create({
      ownerId: input.ownerId,
      name: input.name,
      description: input.description,
      info: input.info,
      status: input.status ?? MerchantStatus.Active,
    });

    const savedEntity = await repo.save(entity);
    return this.toModel(savedEntity);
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
