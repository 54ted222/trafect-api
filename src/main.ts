import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppConsumerModule } from './core/app.consumer.module';
import { AppRestfulModule } from './core/app.restful.module';
import { AppSchedulerModule } from './core/app.scheduler.module';
// import 'dotenv/config';

async function bootstrap() {
  const runType = (process.env.RUN_TYPE ?? 'restful').toLowerCase();
  const runEnv = process.env.RUN_ENV;

  Logger.log(`Application starting with run type: ${runType} (${runEnv}-${process.env.NODE_ENV})`);

  if (runType === 'consumer') {
    await NestFactory.createApplicationContext(AppConsumerModule);
    return;
  }

  if (runType === 'scheduler') {
    await NestFactory.createApplicationContext(AppSchedulerModule);
    return;
  }

  const app = await NestFactory.create(AppRestfulModule);
  await AppRestfulModule.setupSwagger(app);
  await app.listen(process.env.PORT ?? 3000);
  Logger.log(`RESTful API is running on: http://localhost:${process.env.PORT ?? 3000}`);
}

void bootstrap();
