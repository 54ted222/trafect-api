import { ArgumentsHost, ExceptionFilter, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Request } from 'express';
import { BaseType } from '../application/base-type';
import { ReturnCode } from '../application/return-code';
import { Exception } from '../application/exception';
import { ConfigService } from '@nestjs/config';
import { HttpArgumentsHost } from '@nestjs/common/interfaces';

@Injectable()
export class HttpCommonExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,

    private readonly configService: ConfigService,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    try {
      const { httpAdapter } = this.httpAdapterHost;

      const ctx = host.switchToHttp();

      const responseBody: BaseType = {
        metadata: {
          requestId: '', // You can extract requestId from context if available
          timestamp: new Date().toISOString(),
          type: 'result',
          executionTimeMs: -1,
          code: this.getReturnCode(exception),
          message: '',
          systemMessage: exception instanceof Error ? exception.message : 'Unknown error',
        },
        payload: {},
        ...this.debug(exception, ctx),
      };

      httpAdapter.reply(ctx.getResponse(), responseBody, this.getHttpStatus(exception));
    } catch (err) {
      console.error('Error in HttpCommonExceptionFilter:', err);
      const { httpAdapter } = this.httpAdapterHost;
      const ctx = host.switchToHttp();
      const responseBody: BaseType = {
        metadata: {
          requestId: '',
          timestamp: new Date().toISOString(),
          type: 'result',
          executionTimeMs: -1,
          code: ReturnCode.ServerError,
          message: 'An internal server error occurred while processing the exception.',
          systemMessage: err instanceof Error ? err.message : 'Unknown error',
        },
        payload: {},
      };
      httpAdapter.reply(ctx.getResponse(), responseBody, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  private debug(exception: unknown, ctx: HttpArgumentsHost) {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    if (isProd) return {};
    const request = ctx.getRequest<Request>();

    return {
      debug: {
        url: request.url,
        method: request.method,
        headers: request.headers,
        body: request.body,
        params: request.params,
        query: request.query,
        error:
          exception instanceof Error
            ? {
                name: exception.name,
                message: exception.message,
                stack: exception.stack,
              }
            : exception,
        debugData: exception instanceof Exception ? exception.debugData : undefined,
      },
    };
  }

  private getHttpStatus(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }
    if (exception instanceof Exception && exception.httpStatus) {
      return exception.httpStatus;
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private getReturnCode(exception: unknown): ReturnCode {
    if (exception instanceof Exception) {
      return exception.code as ReturnCode;
    }
    return ReturnCode.ServerError;
  }
}
