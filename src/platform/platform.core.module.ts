import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { UnitOfWork } from '../common/application/unit-of-work';
import { TypeOrmUnitOfWork } from '../common/infrastructure/typeorm-unit-of-work';
import { IEventPublisher } from '../common/application/event-publisher';

// Infrastructure
import { UserEntity } from './user/infrastructure/entity/user.entity';
import { SessionEntity } from './user/infrastructure/entity/session.entity';
import { PlatformEventStoreEntity } from './user/infrastructure/entity/platform-event-store.entity';
import { FindUserByEmailRepo } from './user/infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from './user/infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from './user/infrastructure/create-platform-event-store.repo';
import { FindUserByIdRepo } from './user/infrastructure/find-user-by-id.repo';
import { UpdateUserProfileRepo } from './user/infrastructure/update-user-profile.repo';
import { UpdateUserAuthRepo } from './user/infrastructure/update-user-auth.repo';
import { CreateSessionRepo } from './user/infrastructure/create-session.repo';
import { FindSessionByUserIdRepo } from './user/infrastructure/find-session-by-user-id.repo';
import { RevokeSessionsRepo } from './user/infrastructure/revoke-sessions.repo';
import { DeleteExpiredSessionsRepo } from './user/infrastructure/delete-expired-sessions.repo';

// Application
import { RegisterUserCommand } from './user/application/register.command';
import { LoginUserCommand } from './user/application/login.command';
import { GetPersonalProfileQuery } from './user/application/get-personal-profile.query';
import { UpdatePersonalProfileCommand } from './user/application/update-personal-profile.command';
import { SessionService } from './user/application/session.service';
import { SessionFacade } from './user/entrypoint/session.facade';
import { GetUserService } from './user/application/get-user.service';

const platformEntities = [UserEntity, SessionEntity, PlatformEventStoreEntity];

const userRepos = [
  FindUserByEmailRepo,
  CreateUserRepo,
  CreatePlatformEventStoreRepo,
  FindUserByIdRepo,
  UpdateUserProfileRepo,
  UpdateUserAuthRepo,
  CreateSessionRepo,
  FindSessionByUserIdRepo,
  RevokeSessionsRepo,
  DeleteExpiredSessionsRepo,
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
    GetUserService,
    SessionService,
    SessionFacade,
    // common services
    { provide: UnitOfWork, useClass: TypeOrmUnitOfWork },
    IEventPublisher,
  ],
  exports: [
    // 暴露給其他模組使用的服務
    ...userUseCases,
    SessionFacade,
  ],
})
export class PlatformCoreModule {}
