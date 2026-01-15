import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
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
    // PostgreSQL 連線
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');
        const baseConfig = {
          type: 'postgres' as const,
          autoLoadEntities: true,
          synchronize: configService.get<string>('TYPEORM_SYNC') === 'true',
          logging: process.env.TYPEORM_SHOW_SQL === 'true',
        };

        if (databaseUrl) {
          return {
            ...baseConfig,
            url: databaseUrl,
          };
        }

        return {
          ...baseConfig,
          host: configService.get<string>('POSTGRES_HOST') ?? 'localhost',
          port: Number(configService.get<string>('POSTGRES_PORT') ?? 5432),
          username: configService.get<string>('POSTGRES_USER') ?? 'trafect',
          password: configService.get<string>('POSTGRES_PASSWORD') ?? 'trafect',
          database: configService.get<string>('POSTGRES_DB') ?? 'trafect',
        };
      },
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
