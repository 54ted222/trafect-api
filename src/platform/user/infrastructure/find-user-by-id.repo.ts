import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

@Injectable()
export class FindUserByIdRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async findById(userId: number, manager?: EntityManager): Promise<UserModel | null> {
    const repo = manager ? manager.getRepository(UserEntity) : this.userRepo;
    const entity = await repo.findOne({ where: { id: userId } });
    if (!entity) {
      return null;
    }
    return entity.toModel();
  }
}
