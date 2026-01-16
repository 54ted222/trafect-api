import { ArgumentsHost, ExceptionFilter, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Request } from 'express';
import { BaseType } from '../application/base-type';
import { ReturnCode } from '../application/return-code';
import { Exception } from '../application/exception';
import { ConfigService } from '@nestjs/config';
import { HttpArgumentsHost } from '@nestjs/common/interfaces';
import { resolveRequestMetadata } from '../entrypoint/request-metadata.util';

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
      const request = ctx.getRequest<Request>();

      const responseBody: BaseType = {
        metadata: {
          ...resolveRequestMetadata({
            requestId: this.getHeaderValue(request.headers['x-request-id']),
            occurredAt: this.getHeaderValue(request.headers['x-occurred-at']),
            correlationId: this.getHeaderValue(request.headers['x-correlation-id']),
            causationId: this.getHeaderValue(request.headers['x-causation-id']),
          }),
          type: 'result',
          executionTimeMs: -1,
          code: this.getReturnCode(exception),
          message: '',
          systemMessage: exception instanceof Error ? exception.message : 'Unknown error',
        },
        payload: {},
        ...this.debug(exception, ctx),
      };

      // 5xx then log
      if (this.getHttpStatus(exception) >= 500) {
        Logger.error(
          'Unhandled exception caught by HttpCommonExceptionFilter:',
          (exception as any)?.stack ?? exception,
        );
      } else if (this.configService.get<string>('NODE_ENV') !== 'production') {
        if (exception instanceof Error) {
          Logger.warn(
            exception.name +
              ' ' +
              exception.stack +
              (exception.cause ? `\nCaused by: ${JSON.stringify(exception.cause)}` : ''),
            'HttpCommonExceptionFilter',
          );
        }
      }
      httpAdapter.reply(ctx.getResponse(), responseBody, this.getHttpStatus(exception));
    } catch (err) {
      Logger.error('Error in HttpCommonExceptionFilter:', err);
      const { httpAdapter } = this.httpAdapterHost;
      const ctx = host.switchToHttp();
      const request = ctx.getRequest<Request>();

      const responseBody: BaseType = {
        metadata: {
          ...resolveRequestMetadata({
            requestId: this.getHeaderValue(request.headers['x-request-id']),
            occurredAt: this.getHeaderValue(request.headers['x-occurred-at']),
            correlationId: this.getHeaderValue(request.headers['x-correlation-id']),
            causationId: this.getHeaderValue(request.headers['x-causation-id']),
          }),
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
        error:
          exception instanceof Error
            ? {
                name: exception.name,
                message: exception.message,
                stack: exception.stack,
              }
            : exception,
        debugData: exception instanceof Exception ? exception.debug : undefined,
        url: request.url,
        method: request.method,
        headers: request.headers,
        body: request.body,
        params: request.params,
        query: request.query,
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

  private getHeaderValue(value: string | string[] | undefined): string | undefined {
    if (!value) return undefined;
    return Array.isArray(value) ? value[0] : value;
  }
}
