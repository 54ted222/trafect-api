import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

export type UpdateUserPasswordInput = {
  userId: number;
  version: number;
  password: string;
};

@Injectable()
export class UpdateUserPasswordRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async updatePassword(input: UpdateUserPasswordInput, manager?: EntityManager): Promise<UserModel | null> {
    const repo = manager ? manager.getRepository(UserEntity) : this.userRepo;
    const user = await repo.findOne({
      where: { id: input.userId },
      lock: { mode: 'optimistic', version: input.version },
    });

    if (!user) {
      return null;
    }

    user.auth = {
      ...(user.auth ?? { provider: {} }),
      provider: {
        ...(user.auth?.provider ?? {}),
        password: {
          password: input.password,
        },
      },
    };

    const saved = await repo.save(user);
    return saved.toModel();
  }
}
