import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel, UserProfile, UserStatus } from '../domain/user.model';

export type CreateUserInput = {
  email: string;
  password: string;
  profile?: UserProfile;
  key: string;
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
      profile: input.profile,
      isParntner: false,
      isMember: false,
      key: input.key,
      nickName: input.nickName,
      status: UserStatus.Active,
    });

    const savedEntity = await repo.save(entity);
    return savedEntity.toModel();
  }
}
