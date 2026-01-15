import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_FILTER } from '@nestjs/core';
import { HttpCommonExceptionFilter } from '../common/infrastructure/http-common-exception.filter';
import { PlatformCoreModule } from '../platform/platform.core.module';

@Module({
  imports: [
    PlatformCoreModule,
    // 環境變數配置
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    // PostgreSQL 連線
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const baseConfig = {
          type: 'postgres' as const,
          autoLoadEntities: true,
          synchronize: configService.get<string>('TYPEORM_SYNC') === 'true',
          logging: process.env.TYPEORM_SHOW_SQL === 'true',
        };

        const databaseUrl = configService.get<string>('DATABASE_URL');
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
  ],
  providers: [{ provide: APP_FILTER, useClass: HttpCommonExceptionFilter }],
})
export class AppCoreModule {}
