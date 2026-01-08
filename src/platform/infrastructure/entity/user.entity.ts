import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { UserAuth, UserProfile, UserStatus } from '../../domain/user.model';

@Schema({ collection: 'users', timestamps: true })
export class UserDocument extends Document {
  @Prop({ required: true, unique: true })
  email: string;

  @Prop({
    type: {
      provider: [{ type: String, enum: ['password', 'google'] }],
      password: { type: String, required: false },
    },
    required: true,
  })
  auth: UserAuth;

  @Prop({
    _id: false,
    type: {
      phone: { type: String, required: false },
      nickName: { type: String, required: false },
      avatarUrl: { type: String, required: false },
    },
    required: false,
    default: {},
  })
  profile: UserProfile;

  @Prop({ required: true, enum: ['active', 'banned'], default: 'active' })
  status: UserStatus;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(UserDocument);

// 建立索引
// UserSchema.index({ email: 1 }, { unique: true });
// UserSchema.index({ status: 1 });
// UserSchema.index({ 'auth.provider': 1 });
// UserSchema.index({ createdAt: -1 });
