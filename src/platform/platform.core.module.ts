import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { IUnitOfWork } from '../common/application/unit-of-work';
import { TypeOrmUnitOfWork } from '../common/infrastructure/typeorm-unit-of-work';
import { IEventPublisher } from '../common/application/event-publisher';
import { JwtToken } from '../common/application/jwt-token';

// Infrastructure
import { UserEntity } from './infrastructure/entity/user.entity';
import { PlatformEventStoreEntity } from './infrastructure/entity/platform-event-store.entity';
import { MerchantEntity } from './infrastructure/entity/merchant.entity';
import { MerchantPartnerEntity } from './infrastructure/entity/merchant-partner.entity';
import { FindUserByEmailRepo } from './infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from './infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from './infrastructure/create-platform-event-store.repo';
import { FindUserByIdRepo } from './infrastructure/find-user-by-id.repo';
import { UpdateUserProfileRepo } from './infrastructure/update-user-profile.repo';
import { CreateMerchantRepo } from './infrastructure/create-merchant.repo';
import { UpdateMerchantRepo } from './infrastructure/update-merchant.repo';
import { FindMerchantByIdRepo } from './infrastructure/find-merchant-by-id.repo';
import { ListMerchantByUserRepo } from './infrastructure/list-merchant-by-user.repo';
import { CreateMerchantPartnerRepo } from './infrastructure/create-merchant-partner.repo';
import { FindMerchantPartnerRepo } from './infrastructure/find-merchant-partner.repo';
import { RemoveMerchantPartnerRepo } from './infrastructure/remove-merchant-partner.repo';

// Application
import { RegisterUserCommand } from './application/register.command';
import { LoginUserCommand } from './application/login.command';
import { GetPersonalProfileQuery } from './application/get-personal-profile.query';
import { UpdatePersonalProfileCommand } from './application/update-personal-profile.command';
import { GetMerchantListQuery } from './application/get-merchant-list.query';
import { CreateMerchantCommand } from './application/create-merchant.command';
import { DeleteMerchantCommand } from './application/delete-merchant.command';
import { GetMerchantDetailQuery } from './application/get-merchant-detail.query';
import { UpdateMerchantDetailCommand } from './application/update-merchant-detail.command';
import { AddMerchantPartnerCommand } from './application/add-merchant-partner.command';
import { RemoveMerchantPartnerCommand } from './application/remove-merchant-partner.command';
import { LeaveMerchantPartnerCommand } from './application/leave-merchant-partner.command';

const platformEntities = [UserEntity, PlatformEventStoreEntity, MerchantEntity, MerchantPartnerEntity];

const userRepos = [
  FindUserByEmailRepo,
  CreateUserRepo,
  CreatePlatformEventStoreRepo,
  FindUserByIdRepo,
  UpdateUserProfileRepo,
];
const merchantRepos = [CreateMerchantRepo, UpdateMerchantRepo, FindMerchantByIdRepo, ListMerchantByUserRepo];
const merchantPartnerRepos = [CreateMerchantPartnerRepo, FindMerchantPartnerRepo, RemoveMerchantPartnerRepo];

const userUseCases = [RegisterUserCommand, LoginUserCommand, GetPersonalProfileQuery, UpdatePersonalProfileCommand];
const merchantUseCases = [
  GetMerchantListQuery,
  CreateMerchantCommand,
  DeleteMerchantCommand,
  GetMerchantDetailQuery,
  UpdateMerchantDetailCommand,
];
const merchantPartnerUseCases = [AddMerchantPartnerCommand, RemoveMerchantPartnerCommand, LeaveMerchantPartnerCommand];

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
    ...merchantRepos,
    ...merchantPartnerRepos,
    // Application Layer
    ...userUseCases,
    ...merchantUseCases,
    ...merchantPartnerUseCases,
    // common services
    { provide: IUnitOfWork, useClass: TypeOrmUnitOfWork },
    IEventPublisher,
    JwtToken,
  ],
  exports: [
    // 暴露給其他模組使用的服務
    ...userUseCases,
    ...merchantUseCases,
    ...merchantPartnerUseCases,
    // FindUserByEmailRepo,
    // FindUserByIdRepo,
    // FindMerchantByIdRepo,
    // ListMerchantByUserRepo,
    // IEventPublisher,
    JwtToken,
  ],
})
export class PlatformCoreModule {}
