import { Module } from '@nestjs/common';

// Entrypoint
import { RegisterController } from './entrypoint/register.controller';
import { PlatformCoreModule } from './platform.core.module';

@Module({
  imports: [PlatformCoreModule],
  controllers: [RegisterController],
})
export class PlatformRestfulModule {}
