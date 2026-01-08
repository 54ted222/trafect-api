import { Module } from '@nestjs/common';

// Entrypoint
import { RegisterController } from './entrypoint/register.controller';
import { LoginController } from './entrypoint/login.controller';
import { PlatformCoreModule } from './platform.core.module';

@Module({
  imports: [PlatformCoreModule],
  controllers: [RegisterController, LoginController],
})
export class PlatformRestfulModule {}
