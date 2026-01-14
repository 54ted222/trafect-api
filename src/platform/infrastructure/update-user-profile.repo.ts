import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { UserEntity } from './entity/user.entity';
import { UserModel, UserProfile } from '../domain/user.model';

export type UpdateUserProfileInput = {
  userId: number;
  version: number;
  nickName?: string;
  profile: {
    phone?: string;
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
    const user = await repo.findOne({
      where: { id: input.userId },
      lock: { mode: 'optimistic', version: input.version },
    });

    if (!user) {
      return null;
    }

    const nextProfile: UserProfile = {
      ...(user.profile ?? {}),
    };
    let hasUpdate = false;
    let hasProfileUpdate = false;

    if (input.profile.phone !== undefined) {
      nextProfile.phone = input.profile.phone;
      hasUpdate = true;
      hasProfileUpdate = true;
    }
    if (input.profile.avatarUrl !== undefined) {
      nextProfile.avatarUrl = input.profile.avatarUrl;
      hasUpdate = true;
      hasProfileUpdate = true;
    }
    if (input.nickName !== undefined) {
      user.nickName = input.nickName;
      hasUpdate = true;
    }

    if (!hasUpdate) {
      return null;
    }

    if (hasProfileUpdate) {
      user.profile = nextProfile;
    }
    const saved = await repo.save(user);

    return this.toModel(saved);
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
