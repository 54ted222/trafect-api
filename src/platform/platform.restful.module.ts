import { Module } from '@nestjs/common';

// Entrypoint
import { RegisterController } from './entrypoint/register.controller';
import { LoginController } from './entrypoint/login.controller';
import { GetPersonalProfileController } from './entrypoint/get-personal-profile.controller';
import { UpdatePersonalProfileController } from './entrypoint/update-personal-profile.controller';
import { GetMerchantListController } from './entrypoint/get-merchant-list.controller';
import { CreateMerchantController } from './entrypoint/create-merchant.controller';
import { DeleteMerchantController } from './entrypoint/delete-merchant.controller';
import { GetMerchantDetailController } from './entrypoint/get-merchant-detail.controller';
import { UpdateMerchantDetailController } from './entrypoint/update-merchant-detail.controller';
import { AddMerchantPartnerController } from './entrypoint/add-merchant-partner.controller';
import { RemoveMerchantPartnerController } from './entrypoint/remove-merchant-partner.controller';
import { LeaveMerchantPartnerController } from './entrypoint/leave-merchant-partner.controller';
import { PlatformCoreModule } from './platform.core.module';
import { JwtAuthGuard } from '../common/entrypoint/jwt-auth.guard';

@Module({
  imports: [PlatformCoreModule],
  controllers: [
    RegisterController,
    LoginController,
    GetPersonalProfileController,
    UpdatePersonalProfileController,
    GetMerchantListController,
    CreateMerchantController,
    DeleteMerchantController,
    GetMerchantDetailController,
    UpdateMerchantDetailController,
    AddMerchantPartnerController,
    RemoveMerchantPartnerController,
    LeaveMerchantPartnerController,
  ],
  providers: [JwtAuthGuard],
})
export class PlatformRestfulModule {}
