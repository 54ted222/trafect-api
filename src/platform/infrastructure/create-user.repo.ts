import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, ClientSession } from 'mongoose';

import { UserDocument } from './entity/user.entity';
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
    @InjectModel(UserDocument.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async create(input: CreateUserInput, session?: ClientSession): Promise<UserModel> {
    const doc = new this.userModel({
      email: input.email.toLowerCase(),
      auth: {
        provider: [AuthProvider.Password],
        password: input.password,
      },
      profile: {
        phone: input.phone,
        nickName: input.nickName,
        avatarUrl: input.avatarUrl,
      },
      status: UserStatus.Active,
    });

    const savedDoc = await doc.save({ session });
    return this.toModel(savedDoc);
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
