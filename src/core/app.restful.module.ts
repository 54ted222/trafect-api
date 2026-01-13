import { Logger, Module } from '@nestjs/common';
import { INestApplication } from '@nestjs/common';
import { AppCoreModule } from './app.core.module';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { PlatformRestfulModule } from '../platform/platform.restful.module';

@Module({
  imports: [AppCoreModule, PlatformRestfulModule],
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
      const swaggerAuthToken = configService.get<string>('SWAGGER_AUTH_TOKEN') ?? '';

      const swaggerConfig = new DocumentBuilder()
        .setTitle(swaggerTitle)
        .setDescription(swaggerDescription)
        .setVersion(swaggerVersion)
        .addBearerAuth()
        .build();
      const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
      const swaggerOptions = {
        swaggerOptions: {
          persistAuthorization: true,
        },
        customJsStr: swaggerAuthToken
          ? `
            (() => {
              const token = ${JSON.stringify(swaggerAuthToken)};
              if (!token) {
                return;
              }
              const applyAuth = () => {
                try {
                  if (window.ui && window.ui.preauthorizeApiKey) {
                    window.ui.preauthorizeApiKey('bearer', token);
                  }
                } catch (error) {
                  // ignore
                }
              };
              if (document.readyState === 'complete') {
                applyAuth();
              } else {
                window.addEventListener('load', applyAuth);
              }
            })();
          `
          : undefined,
      };
      SwaggerModule.setup(swaggerPath, app, swaggerDocument, swaggerOptions);
      Logger.log(`Swagger is available at: http://localhost:${process.env.PORT ?? 3000}${swaggerPath}`);
    }
  }
}
