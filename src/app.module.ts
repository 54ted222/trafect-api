import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PlatformRestfulModule } from './platform/platform.restful.module';

// User Module

@Module({
  imports: [
    // 環境變數配置
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    // MongoDB 連線
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/trafect',
      }),
      inject: [ConfigService],
    }),
    // 事件模組
    EventEmitterModule.forRoot(),
    // User 模組
    PlatformRestfulModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
