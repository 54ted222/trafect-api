import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';

import { UserEventStoreDocument } from './entity/user-event-store.entity';

export type CreateUserEventStoreInput = {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'event';
    name: string;
    eventId: string;
  };
  payload: unknown;
};

@Injectable()
export class CreateUserEventStoreRepo {
  constructor(
    @InjectModel(UserEventStoreDocument.name)
    private readonly userEventStoreModel: Model<UserEventStoreDocument>,
  ) {}

  async create(input: CreateUserEventStoreInput, session?: ClientSession): Promise<void> {
    const doc = new this.userEventStoreModel({
      metadata: input.metadata,
      payload: input.payload,
    });

    await doc.save({ session });
  }
}
