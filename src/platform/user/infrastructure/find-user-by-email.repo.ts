import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

@Injectable()
export class FindUserByEmailRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async findByEmail(email: string, manager?: EntityManager): Promise<UserModel | null> {
    const repo = manager ? manager.getRepository(UserEntity) : this.userRepo;
    const entity = await repo.findOne({ where: { email: email.toLowerCase() } });
    if (!entity) {
      return null;
    }
    return entity.toModel();
  }
}
