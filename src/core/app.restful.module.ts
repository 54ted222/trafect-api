import { Logger, Module } from '@nestjs/common';
import { INestApplication } from '@nestjs/common';
import { AppCoreModule } from './app.core.module';
import { UserRestfulModule } from '../user/user.restful.module';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

@Module({
  imports: [AppCoreModule, UserRestfulModule],
})
export class AppRestfulModule {
  static async setupSwagger(app: INestApplication): Promise<void> {
    const configService = app.get<ConfigService>(ConfigService);
    const swaggerEnabled = (configService.get<string>('SWAGGER_ENABLED') ?? 'false').toLowerCase() === 'true';

    if (swaggerEnabled) {
      const swaggerTitle = 'Trafect API';
      const swaggerDescription = 'API documentation';
      const swaggerVersion = '1.0';
      const swaggerPath = configService.get<string>('SWAGGER_PATH') ?? '/develop/swagger';

      const swaggerConfig = new DocumentBuilder()
        .setTitle(swaggerTitle)
        .setDescription(swaggerDescription)
        .setVersion(swaggerVersion)
        .build();
      const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
      SwaggerModule.setup(swaggerPath, app, swaggerDocument);
      Logger.log(`Swagger is available at: http://localhost:${process.env.PORT ?? 3000}${swaggerPath}`);
    }
  }
}
