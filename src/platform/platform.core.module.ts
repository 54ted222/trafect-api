import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { UnitOfWork } from '../common/application/unit-of-work';
import { TypeOrmUnitOfWork } from '../common/infrastructure/typeorm-unit-of-work';
import { IEventPublisher } from '../common/application/event-publisher';

// Infrastructure
import { UserEntity } from './user/infrastructure/entity/user.entity';
import { TokenEntity } from './auth/infrastructure/entity/token.entity';
import { PlatformEventStoreEntity } from './event-store/infrastructure/entity/platform-event-store.entity';
import { PlatformStreamHeadEntity } from './event-store/infrastructure/entity/platform-stream-head.entity';
import { FindUserByEmailRepo } from './user/infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from './user/infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from './event-store/infrastructure/create-platform-event-store.repo';
import { UpdatePlatformStreamHeadRepo } from './event-store/infrastructure/update-platform-stream-head.repo';
import { FindUserByIdRepo } from './user/infrastructure/find-user-by-id.repo';
import { UpdateUserProfileRepo } from './user/infrastructure/update-user-profile.repo';
import { UpdateUserAuthRepo } from './user/infrastructure/update-user-auth.repo';
import { UpdateUserPasswordRepo } from './user/infrastructure/update-user-password.repo';
import { CreateTokenRepo } from './auth/infrastructure/create-token-model.repo';
import { FindTokenModelByUserIdRepo } from './auth/infrastructure/find-token-model-by-user-id.repo';
import { RevokeTokenModelsRepo } from './auth/infrastructure/revoke-token-models.repo';
import { DeleteExpiredTokenModelsRepo } from './auth/infrastructure/delete-expired-token-models.repo';
import { AppendPlatformEventStoreService } from './event-store/application/append-platform-event-store.service';

// Application
import { RegisterUserCommand } from './auth/application/register.command';
import { LoginUserCommand } from './auth/application/login.command';
import { ChangePasswordCommand } from './auth/application/change-password.command';
import { RefreshTokenCommand } from './auth/application/refresh-token.command';
import { SignOutCommand } from './auth/application/sign-out.command';
import { RevokeTokensCommand } from './auth/application/revoke-tokens.command';
import { GetPersonalProfileQuery } from './user/application/get-personal-profile.query';
import { UpdatePersonalProfileCommand } from './user/application/update-personal-profile.command';
import { GetPersonalSummaryQuery } from './user/application/get-personal-summary.query';
import { JwtTokenService } from './auth/application/jwt-token.service';
import { CleanUpExpiredTokensService } from './auth/application/clean-up-expired-tokens.service';
import { CreateLoginTokensService } from './auth/application/create-login-tokens.service';
import { CreateAccessTokenService } from './auth/application/create-access-token.service';
import { VerifyAccessTokenService } from './auth/application/verify-access-token.service';
import { EnsureSessionExistsService } from './auth/application/ensure-session-exists.service';
import { TokenFacade } from './auth/entrypoint/token.facade';
import { GetUserService } from './user/application/get-user.service';

const platformEntities = [UserEntity, TokenEntity, PlatformEventStoreEntity, PlatformStreamHeadEntity];

const platformRepos = [
  FindUserByEmailRepo,
  CreateUserRepo,
  CreatePlatformEventStoreRepo,
  UpdatePlatformStreamHeadRepo,
  FindUserByIdRepo,
  UpdateUserProfileRepo,
  UpdateUserAuthRepo,
  UpdateUserPasswordRepo,
  CreateTokenRepo,
  FindTokenModelByUserIdRepo,
  RevokeTokenModelsRepo,
  DeleteExpiredTokenModelsRepo,
];

const userUseCases = [
  GetPersonalSummaryQuery,
  GetPersonalProfileQuery,
  UpdatePersonalProfileCommand,
];

const authUseCases = [
  RegisterUserCommand,
  LoginUserCommand,
  ChangePasswordCommand,
  SignOutCommand,
  RefreshTokenCommand,
  RevokeTokensCommand,
];

@Module({
  imports: [
    // 引入 TypeORM Entities
    TypeOrmModule.forFeature(platformEntities),
    // 引入事件模組
    EventEmitterModule.forRoot(),
  ],
  providers: [
    // Infrastructure Layer
    ...platformRepos,
    // Application Layer
    ...userUseCases,
    ...authUseCases,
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
    ...authUseCases,
    TokenFacade,
  ],
})
export class PlatformCoreModule {}
