import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel, UserProfile } from '../domain/user.model';

export type UpdateUserProfileInput = {
  userId: string;
  profile: {
    phone?: string;
    nickName?: string;
    avatarUrl?: string;
  };
};

@Injectable()
export class UpdateUserProfileRepo {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
  ) {}

  async updateProfile(input: UpdateUserProfileInput, manager?: EntityManager): Promise<UserModel | null> {
    const repo = manager ? manager.getRepository(UserEntity) : this.userRepo;
    const user = await repo.findOne({ where: { id: input.userId } });

    if (!user) {
      return null;
    }

    const nextProfile: UserProfile = {
      ...(user.profile ?? {}),
    };
    let hasUpdate = false;

    if (input.profile.phone !== undefined) {
      nextProfile.phone = input.profile.phone;
      hasUpdate = true;
    }
    if (input.profile.nickName !== undefined) {
      nextProfile.nickName = input.profile.nickName;
      hasUpdate = true;
    }
    if (input.profile.avatarUrl !== undefined) {
      nextProfile.avatarUrl = input.profile.avatarUrl;
      hasUpdate = true;
    }

    if (!hasUpdate) {
      return null;
    }

    user.profile = nextProfile;
    const saved = await repo.save(user);

    return this.toModel(saved);
  }

  private toModel(entity: UserEntity): UserModel {
    return {
      id: entity.id,
      email: entity.email,
      auth: entity.auth,
      profile: entity.profile,
      status: entity.status,
    };
  }
}
