import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { UnitOfWork } from '../common/application/unit-of-work';
import { TypeOrmUnitOfWork } from '../common/infrastructure/typeorm-unit-of-work';
import { IEventPublisher } from '../common/application/event-publisher';
import { JwtToken } from '../common/application/jwt-token';

// Infrastructure
import { UserEntity } from './infrastructure/entity/user.entity';
import { PlatformEventStoreEntity } from './infrastructure/entity/platform-event-store.entity';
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

const platformEntities = [UserEntity, PlatformEventStoreEntity];

const userRepos = [
  FindUserByEmailRepo,
  CreateUserRepo,
  CreatePlatformEventStoreRepo,
  FindUserByIdRepo,
  UpdateUserProfileRepo,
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
    // FindUserByEmailRepo,
    // FindUserByIdRepo,
    // IEventPublisher,
    JwtToken,
  ],
})
export class PlatformCoreModule {}
