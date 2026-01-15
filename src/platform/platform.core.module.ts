import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { UnitOfWork } from '../common/application/unit-of-work';
import { TypeOrmUnitOfWork } from '../common/infrastructure/typeorm-unit-of-work';
import { IEventPublisher } from '../common/application/event-publisher';
import { JwtToken } from '../common/application/jwt-token';

// Infrastructure
import { UserEntity } from './user/infrastructure/entity/user.entity';
import { PlatformEventStoreEntity } from './user/infrastructure/entity/platform-event-store.entity';
import { FindUserByEmailRepo } from './user/infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from './user/infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from './user/infrastructure/create-platform-event-store.repo';
import { FindUserByIdRepo } from './user/infrastructure/find-user-by-id.repo';
import { UpdateUserProfileRepo } from './user/infrastructure/update-user-profile.repo';
import { UpdateUserAuthRepo } from './user/infrastructure/update-user-auth.repo';

// Application
import { RegisterUserCommand } from './user/application/register.command';
import { LoginUserCommand } from './user/application/login.command';
import { GetPersonalProfileQuery } from './user/application/get-personal-profile.query';
import { UpdatePersonalProfileCommand } from './user/application/update-personal-profile.command';

const platformEntities = [UserEntity, PlatformEventStoreEntity];

const userRepos = [
  FindUserByEmailRepo,
  CreateUserRepo,
  CreatePlatformEventStoreRepo,
  FindUserByIdRepo,
  UpdateUserProfileRepo,
  UpdateUserAuthRepo,
];

const userUseCases = [RegisterUserCommand, LoginUserCommand, GetPersonalProfileQuery, UpdatePersonalProfileCommand];

@Module({
  imports: [
    // 引入 TypeORM Entities
    TypeOrmModule.forFeature(platformEntities),
    // 引入事件模組
    EventEmitterModule.forRoot(),
  ],
  providers: [
    // Infrastructure Layer
    ...userRepos,
    // Application Layer
    ...userUseCases,
    // common services
    { provide: UnitOfWork, useClass: TypeOrmUnitOfWork },
    IEventPublisher,
    JwtToken,
  ],
  exports: [
    // 暴露給其他模組使用的服務
    ...userUseCases,
    JwtToken,
  ],
})
export class PlatformCoreModule {}
