import { Logger, ValidationError, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppConsumerModule } from './core/app.consumer.module';
import { AppRestfulModule } from './core/app.restful.module';
import { AppSchedulerModule } from './core/app.scheduler.module';
import { SimpleLogger } from './core/utils/simple-logger.service';
import { oops } from './common/application/exception';
import { ReturnCode } from './common/application/return-code';
// import 'dotenv/config';

async function bootstrap() {
  const runType = (process.env.RUN_TYPE ?? 'restful').toLowerCase();
  const runEnv = process.env.RUN_ENV;

  const logger = new SimpleLogger();
  Logger.overrideLogger(logger);

  Logger.log(`Application starting with run type: ${runType} (${runEnv}-${process.env.NODE_ENV})`);

  if (runType === 'consumer') {
    await NestFactory.createApplicationContext(AppConsumerModule, { logger });
    return;
  }

  if (runType === 'scheduler') {
    await NestFactory.createApplicationContext(AppSchedulerModule, { logger });
    return;
  }

  const app = await NestFactory.create(AppRestfulModule, { logger });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      exceptionFactory: (errors: ValidationError[]) =>
        oops('Invalid request', ReturnCode.ClientError, 400).withDebug(errors),
    }),
  );
  await AppRestfulModule.setupSwagger(app);
  await app.listen(process.env.PORT ?? 3000);
  Logger.log(`RESTful API is running on: http://localhost:${process.env.PORT ?? 3000}`);
}

void bootstrap();
