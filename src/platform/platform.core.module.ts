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

// Application
import { RegisterUserCommand } from './application/register.command';
import { LoginUserCommand } from './application/login.command';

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
    {
      provide: IUnitOfWork,
      useClass: MongooseUnitOfWork,
    },
    IEventPublisher,
    // Application Layer
    RegisterUserCommand,
    LoginUserCommand,
  ],
  exports: [
    // 暴露給其他模組使用的服務
    RegisterUserCommand,
    LoginUserCommand,
    FindUserByEmailRepo,
    IEventPublisher,
  ],
})
export class PlatformCoreModule {}
