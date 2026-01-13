import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

@Injectable()
export class FindUserByEmailRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async findByEmail(email: string): Promise<UserModel | null> {
    const entity = await this.userRepo.findOne({ where: { email: email.toLowerCase() } });
    if (!entity) {
      return null;
    }
    return this.toModel(entity);
  }

  private toModel(entity: UserEntity): UserModel {
    return {
      id: entity.id,
      email: entity.email,
      auth: entity.auth,
      profile: entity.profile,
      nickName: entity.nickName,
      status: entity.status,
      version: entity.version,
    };
  }
}
