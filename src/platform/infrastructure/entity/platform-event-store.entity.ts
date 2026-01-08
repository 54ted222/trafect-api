import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { DomainEvent } from '../../../common/application/domain-enum';

@Schema({ collection: 'platform_event_store', timestamps: true })
export class PlatformEventStoreDocument extends Document {
  // {
  //     requestId: { type: String, required: true },
  //     timestamp: { type: String, required: true },
  //     type: { type: String, required: true },
  //     name: { type: String, required: true, enum: Object.values(DomainEvent) },
  //     eventId: { type: String, required: true, unique: true },
  //   }
  @Prop({
    type: Object,
    required: true,
  })
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'event';
    name: DomainEvent;
    eventId: string;
  };

  @Prop({ type: Object, required: true })
  payload: any;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;
}

export const PlatformEventStoreSchema = SchemaFactory.createForClass(PlatformEventStoreDocument);

// 建立索引
PlatformEventStoreSchema.index({ 'metadata.eventId': 1 }, { unique: true });
PlatformEventStoreSchema.index({ 'metadata.name': 1 });
PlatformEventStoreSchema.index({ 'metadata.timestamp': -1 });
PlatformEventStoreSchema.index({ createdAt: -1 });
