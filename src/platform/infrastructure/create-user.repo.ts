import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel, AuthProvider, UserStatus } from '../domain/user.model';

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
      auth: {
        provider: [AuthProvider.Password],
        password: input.password,
      },
      profile: {
        phone: input.phone,
        avatarUrl: input.avatarUrl,
      },
      nickName: input.nickName,
      status: UserStatus.Active,
    });

    const savedEntity = await repo.save(entity);
    return this.toModel(savedEntity);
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
