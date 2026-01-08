import { Module } from '@nestjs/common';

// Core Module
import { UserCoreModule } from './user.core.module';

// Entrypoint
import { RegisterController } from './entrypoint/register.controller';

@Module({
  imports: [UserCoreModule],
  controllers: [RegisterController],
})
export class UserRestfulModule {}
