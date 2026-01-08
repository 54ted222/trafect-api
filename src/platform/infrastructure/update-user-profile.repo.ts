import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';

import { UserDocument } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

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
    @InjectModel(UserDocument.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async updateProfile(input: UpdateUserProfileInput, session?: ClientSession): Promise<UserModel | null> {
    const update: Record<string, string | null> = {};

    if (input.profile.phone !== undefined) {
      update['profile.phone'] = input.profile.phone;
    }
    if (input.profile.nickName !== undefined) {
      update['profile.nickName'] = input.profile.nickName;
    }
    if (input.profile.avatarUrl !== undefined) {
      update['profile.avatarUrl'] = input.profile.avatarUrl;
    }

    if (Object.keys(update).length === 0) {
      return null;
    }

    const doc = await this.userModel.findByIdAndUpdate(input.userId, { $set: update }, { new: true, session }).exec();

    if (!doc) {
      return null;
    }

    return this.toModel(doc);
  }

  private toModel(doc: UserDocument): UserModel {
    return {
      id: doc._id.toString(),
      email: doc.email,
      auth: doc.auth,
      profile: doc.profile,
      status: doc.status,
    };
  }
}
