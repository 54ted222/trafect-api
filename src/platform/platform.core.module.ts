import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { UnitOfWork } from '../common/application/unit-of-work';
import { TypeOrmUnitOfWork } from '../common/infrastructure/typeorm-unit-of-work';
import { IEventPublisher } from '../common/application/event-publisher';

// Infrastructure
import { UserEntity } from './user/infrastructure/entity/user.entity';
import { TokenEntity } from './token/infrastructure/entity/token.entity';
import { PlatformEventStoreEntity } from './event-store/infrastructure/entity/platform-event-store.entity';
import { PlatformStreamHeadEntity } from './event-store/infrastructure/entity/platform-stream-head.entity';
import { FindUserByEmailRepo } from './user/infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from './user/infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from './event-store/infrastructure/create-platform-event-store.repo';
import { UpdatePlatformStreamHeadRepo } from './event-store/infrastructure/update-platform-stream-head.repo';
import { FindUserByIdRepo } from './user/infrastructure/find-user-by-id.repo';
import { UpdateUserProfileRepo } from './user/infrastructure/update-user-profile.repo';
import { UpdateUserAuthRepo } from './user/infrastructure/update-user-auth.repo';
import { CreateTokenRepo } from './token/infrastructure/create-token-model.repo';
import { FindTokenModelByUserIdRepo } from './token/infrastructure/find-token-model-by-user-id.repo';
import { RevokeTokenModelsRepo } from './token/infrastructure/revoke-token-models.repo';
import { DeleteExpiredTokenModelsRepo } from './token/infrastructure/delete-expired-token-models.repo';
import { AppendPlatformEventStoreService } from './event-store/application/append-platform-event-store.service';

// Application
import { RegisterUserCommand } from './user/application/register.command';
import { LoginUserCommand } from './user/application/login.command';
import { GetPersonalProfileQuery } from './user/application/get-personal-profile.query';
import { UpdatePersonalProfileCommand } from './user/application/update-personal-profile.command';
import { JwtTokenService } from './token/application/jwt-token.service';
import { CleanUpExpiredTokensService } from './token/application/clean-up-expired-tokens.service';
import { CreateLoginTokensService } from './token/application/create-login-tokens.service';
import { CreateAccessTokenService } from './token/application/create-access-token.service';
import { VerifyAccessTokenService } from './token/application/verify-access-token.service';
import { EnsureSessionExistsService } from './token/application/ensure-session-exists.service';
import { TokenFacade } from './token/entrypoint/token.facade';
import { GetUserService } from './user/application/get-user.service';

const platformEntities = [UserEntity, TokenEntity, PlatformEventStoreEntity, PlatformStreamHeadEntity];

const userRepos = [
  FindUserByEmailRepo,
  CreateUserRepo,
  CreatePlatformEventStoreRepo,
  UpdatePlatformStreamHeadRepo,
  FindUserByIdRepo,
  UpdateUserProfileRepo,
  UpdateUserAuthRepo,
  CreateTokenRepo,
  FindTokenModelByUserIdRepo,
  RevokeTokenModelsRepo,
  DeleteExpiredTokenModelsRepo,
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
    AppendPlatformEventStoreService,
    GetUserService,
    JwtTokenService,
    CleanUpExpiredTokensService,
    CreateLoginTokensService,
    CreateAccessTokenService,
    VerifyAccessTokenService,
    EnsureSessionExistsService,
    TokenFacade,
    // common services
    { provide: UnitOfWork, useClass: TypeOrmUnitOfWork },
    IEventPublisher,
  ],
  exports: [
    // 暴露給其他模組使用的服務
    ...userUseCases,
    TokenFacade,
  ],
})
export class PlatformCoreModule {}
