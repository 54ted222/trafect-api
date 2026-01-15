import { Module } from '@nestjs/common';

// Entrypoint
import { RegisterController } from './entrypoint/register.controller';
import { LoginController } from './entrypoint/login.controller';
import { GetPersonalProfileController } from './entrypoint/get-personal-profile.controller';
import { UpdatePersonalProfileController } from './entrypoint/update-personal-profile.controller';
import { PlatformCoreModule } from './platform.core.module';
import { JwtAuthGuard } from '../common/entrypoint/jwt-auth.guard';

@Module({
  imports: [PlatformCoreModule],
  controllers: [
    RegisterController,
    LoginController,
    GetPersonalProfileController,
    UpdatePersonalProfileController,
  ],
  providers: [JwtAuthGuard],
})
export class PlatformRestfulModule {}
