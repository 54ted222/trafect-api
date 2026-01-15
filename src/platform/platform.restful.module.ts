import { Module } from '@nestjs/common';

// Entrypoint
import { PlatformCoreModule } from './platform.core.module';
import { JwtAuthGuard } from '../common/entrypoint/jwt-auth.guard';
import { RegisterController } from './user/entrypoint/register.controller';
import { LoginController } from './user/entrypoint/login.controller';
import { GetPersonalProfileController } from './user/entrypoint/get-personal-profile.controller';
import { UpdatePersonalProfileController } from './user/entrypoint/update-personal-profile.controller';

@Module({
  imports: [PlatformCoreModule],
  controllers: [RegisterController, LoginController, GetPersonalProfileController, UpdatePersonalProfileController],
  providers: [JwtAuthGuard],
})
export class PlatformRestfulModule {}
