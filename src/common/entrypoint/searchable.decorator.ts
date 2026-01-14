import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import * as qs from 'qs';

import { oops } from '../application/exception';
import { ReturnCode } from '../application/return-code';
import { Request } from 'express';
import { ISearchable } from '../application/base-type';

type SearchableDtoConstructor<T> = new (...args: any[]) => T;

const extractRawQuery = (request: Request): Record<string, any> | null => {
  const url = request.originalUrl ?? request.url ?? '';
  const queryIndex = url.indexOf('?');
  if (queryIndex < 0) return null;

  const queryString = url.slice(queryIndex + 1);
  if (!queryString) return null;

  return qs.parse(queryString, { allowDots: true, ignoreQueryPrefix: true }) as Record<string, any>;
};

export const SearchableQuery = createParamDecorator(
  (dtoClass: SearchableDtoConstructor<ISearchable> | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<Request>();
    if (!dtoClass || !request) return undefined;

    const rawQuery = extractRawQuery(request);
    if (!rawQuery) return null;

    const dto = plainToInstance(dtoClass, rawQuery, { enableImplicitConversion: true });
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length) throw oops('Invalid query params', ReturnCode.ClientError, 400).withCause(errors);
    return dto;
  },
);
