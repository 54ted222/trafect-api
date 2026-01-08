import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';

import { PlatformEventStoreDocument } from './entity/platform-event-store.entity';

export type CreatePlatformEventStoreInput = {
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
export class CreatePlatformEventStoreRepo {
  constructor(
    @InjectModel(PlatformEventStoreDocument.name)
    private readonly platformEventStoreModel: Model<PlatformEventStoreDocument>,
  ) {}

  async create(input: CreatePlatformEventStoreInput, session?: ClientSession): Promise<void> {
    const doc = new this.platformEventStoreModel({
      metadata: input.metadata,
      payload: input.payload,
    });

    await doc.save({ session });
  }
}
