import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { UserDocument } from './entity/user.entity';
import { UserModel } from '../domain/user.model';

@Injectable()
export class FindUserByEmailRepo {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async findByEmail(email: string): Promise<UserModel | null> {
    const doc = await this.userModel.findOne({ email: email.toLowerCase() }).exec();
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
