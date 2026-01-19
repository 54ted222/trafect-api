import { Module } from '@nestjs/common';

// Entrypoint
import { PlatformCoreModule } from './platform.core.module';
import { JwtAuthGuard } from '../common/entrypoint/jwt-auth.guard';
import { RegisterController } from './auth/entrypoint/register.controller';
import { LoginController } from './auth/entrypoint/login.controller';
import { GetPersonalProfileController } from './user/entrypoint/get-personal-profile.controller';
import { UpdatePersonalProfileController } from './user/entrypoint/update-personal-profile.controller';
import { ChangePasswordController } from './auth/entrypoint/change-password.controller';
import { RefreshTokenController } from './auth/entrypoint/refresh-token.controller';
import { SignOutController } from './auth/entrypoint/sign-out.controller';
import { RevokeTokensController } from './auth/entrypoint/revoke-tokens.controller';
import { GetPersonalSummaryController } from './user/entrypoint/get-personal-summary.controller';

@Module({
  imports: [PlatformCoreModule],
  controllers: [
    RegisterController,
    LoginController,
    ChangePasswordController,
    SignOutController,
    RefreshTokenController,
    RevokeTokensController,
    GetPersonalSummaryController,
    GetPersonalProfileController,
    UpdatePersonalProfileController,
  ],
  providers: [JwtAuthGuard],
})
export class PlatformRestfulModule {}
