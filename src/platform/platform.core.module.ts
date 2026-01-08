import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { IUnitOfWork } from '../common/application/unit-of-work';
import { MongooseUnitOfWork } from '../common/infrastructure/mongoose-unit-of-work';
import { IEventPublisher } from '../common/application/event-publisher';

// Infrastructure
import { UserDocument, UserSchema } from './infrastructure/entity/user.entity';
import {
  PlatformEventStoreDocument,
  PlatformEventStoreSchema,
} from './infrastructure/entity/platform-event-store.entity';
import { FindUserByEmailRepo } from './infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from './infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from './infrastructure/create-platform-event-store.repo';
import { FindUserByIdRepo } from './infrastructure/find-user-by-id.repo';
import { UpdateUserProfileRepo } from './infrastructure/update-user-profile.repo';

// Application
import { RegisterUserCommand } from './application/register.command';
import { LoginUserCommand } from './application/login.command';
import { GetPersonalProfileQuery } from './application/get-personal-profile.query';
import { UpdatePersonalProfileCommand } from './application/update-personal-profile.command';

@Module({
  imports: [
    // 引入 Mongoose 模型
    MongooseModule.forFeature([
      { name: UserDocument.name, schema: UserSchema },
      { name: PlatformEventStoreDocument.name, schema: PlatformEventStoreSchema },
    ]),
    // 引入事件模組
    EventEmitterModule.forRoot(),
  ],
  providers: [
    // Infrastructure Layer
    FindUserByEmailRepo,
    CreateUserRepo,
    CreatePlatformEventStoreRepo,
    FindUserByIdRepo,
    UpdateUserProfileRepo,
    {
      provide: IUnitOfWork,
      useClass: MongooseUnitOfWork,
    },
    IEventPublisher,
    // Application Layer
    RegisterUserCommand,
    LoginUserCommand,
    GetPersonalProfileQuery,
    UpdatePersonalProfileCommand,
  ],
  exports: [
    // 暴露給其他模組使用的服務
    RegisterUserCommand,
    LoginUserCommand,
    GetPersonalProfileQuery,
    UpdatePersonalProfileCommand,
    FindUserByEmailRepo,
    FindUserByIdRepo,
    IEventPublisher,
  ],
})
export class PlatformCoreModule {}
