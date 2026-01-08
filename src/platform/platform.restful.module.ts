import { Module } from '@nestjs/common';

// Entrypoint
import { RegisterController } from './entrypoint/register.controller';
import { LoginController } from './entrypoint/login.controller';
import { GetPersonalInfoController } from './entrypoint/get-personal-info.controller';
import { UpdatePersonalInfoController } from './entrypoint/update-personal-info.controller';
import { PlatformCoreModule } from './platform.core.module';
import { JwtAuthGuard } from '../common/entrypoint/jwt-auth.guard';

@Module({
  imports: [PlatformCoreModule],
  controllers: [RegisterController, LoginController, GetPersonalInfoController, UpdatePersonalInfoController],
  providers: [JwtAuthGuard],
})
export class PlatformRestfulModule {}
