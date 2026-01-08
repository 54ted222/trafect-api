import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_FILTER } from '@nestjs/core';
import { HttpCommonExceptionFilter } from '../common/infrastructure/http-common-exception.filter';
import { PlatformCoreModule } from '../platform/platform.core.module';

@Module({
  imports: [
    PlatformCoreModule,
    // 環境變數配置
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    // MongoDB 連線
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI') ?? 'mongodb://localhost:27017',
        dbName: configService.get<string>('MONGODB_DB_NAME') ?? 'trafect',
      }),
      inject: [ConfigService],
    }),
    // 事件模組
    EventEmitterModule.forRoot(),
  ],
  providers: [{ provide: APP_FILTER, useClass: HttpCommonExceptionFilter }],
})
export class AppCoreModule {}
