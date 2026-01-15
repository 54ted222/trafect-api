import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

export type UpdateUserAuthInput = {
  userId: number;
  version: number;
  lastLoginAt: Date;
};

@Injectable()
export class UpdateUserAuthRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async updateLogin(input: UpdateUserAuthInput, manager?: EntityManager): Promise<UserModel | null> {
    const repo = manager ? manager.getRepository(UserEntity) : this.userRepo;
    const user = await repo.findOne({
      where: { id: input.userId },
      lock: { mode: 'optimistic', version: input.version },
    });

    if (!user) {
      return null;
    }

    const nextLoginCount = (user.auth?.loginCount ?? 0) + 1;
    user.auth = {
      ...(user.auth ?? { provider: {} }),
      loginCount: nextLoginCount,
      lastLoginAt: input.lastLoginAt,
    };

    const saved = await repo.save(user);
    return saved.toModel();
  }
}
