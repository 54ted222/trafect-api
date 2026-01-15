import { Injectable } from '@nestjs/common';

import { EntityManager } from 'typeorm';
import { UserModel } from '../domain/user.model';
import { FindUserByEmailRepo } from '../infrastructure/find-user-by-email.repo';
import { FindUserByIdRepo } from '../infrastructure/find-user-by-id.repo';
import { ProfileSecurityService } from './profile-security.service';

@Injectable()
export class GetUserService {
  constructor(
    private readonly findUserByIdRepo: FindUserByIdRepo,
    private readonly findUserByEmailRepo: FindUserByEmailRepo,
  ) {}

  async getUserById(userId: number, manager?: EntityManager): Promise<UserModel | null> {
    const user = await this.findUserByIdRepo.findById(userId, manager);
    if (!user) {
      return null;
    }

    const profile = await ProfileSecurityService.decryptProfile(user.key, user.profile);
    return { ...user, profile };
  }

  async getUserByEmail(email: string, manager?: EntityManager): Promise<UserModel | null> {
    const user = await this.findUserByEmailRepo.findByEmail(email, manager);
    if (!user) {
      return null;
    }

    const profile = await ProfileSecurityService.decryptProfile(user.key, user.profile);
    return { ...user, profile };
  }
}
