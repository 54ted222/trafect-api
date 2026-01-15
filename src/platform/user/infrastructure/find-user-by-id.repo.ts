import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

@Injectable()
export class FindUserByIdRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async findById(userId: number): Promise<UserModel | null> {
    const entity = await this.userRepo.findOne({ where: { id: userId } });
    if (!entity) {
      return null;
    }
    return entity.toModel();
  }
}
