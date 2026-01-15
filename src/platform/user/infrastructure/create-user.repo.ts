import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel, UserStatus } from '../domain/user.model';
import { ProfileSecurity } from '../domain/profile-protection.value';

export type CreateUserInput = {
  email: string;
  password: string;
  phone?: string;
  nickName?: string;
  avatarUrl?: string;
};

@Injectable()
export class CreateUserRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async create(input: CreateUserInput, manager?: EntityManager): Promise<UserModel> {
    const repo = manager ? manager.getRepository(UserEntity) : this.userRepo;
    const entity = repo.create({
      email: input.email.toLowerCase(),
      avatarUrl: input.avatarUrl,
      auth: {
        provider: {
          password: {
            password: input.password,
          },
        },
        loginCount: 0,
        lastLoginAt: null,
      },
      profile: {
        phone: input.phone,
      },
      isParntner: false,
      isMember: false,
      key: ProfileSecurity.generateKey(),
      nickName: input.nickName,
      status: UserStatus.Active,
    });

    const savedEntity = await repo.save(entity);
    return savedEntity.toModel();
  }
}
