import { Controller, Get, Headers, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min, ValidateNested } from 'class-validator';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import dayjs from 'dayjs';

import { DomainQuery } from '../../common/application/domain-enum';
import { oops } from '../../common/application/exception';
import { ReturnCode } from '../../common/application/return-code';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';
import { SearchableQuery } from '../../common/entrypoint/searchable.decorator';

import { GetMerchantListQuery, GetMerchantListQueryDto } from '../application/get-merchant-list.query';
import { MerchantStatus } from '../domain/merchant.model';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'name', 'status'] as const;

class PaginationQueryDto {
  @IsInt()
  @Min(1)
  @Transform(({ value }) => (value === undefined ? 1 : value))
  @Type(() => Number)
  page: number;

  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  @Transform(({ value }) => (value === undefined ? DEFAULT_PAGE_SIZE : value))
  @Type(() => Number)
  @IsOptional()
  size?: number;
}

class FilterQueryDto {
  @IsEnum(MerchantStatus)
  @IsOptional()
  status?: MerchantStatus;
}

class SortQueryDto {
  @IsIn(ALLOWED_SORT_FIELDS)
  field: (typeof ALLOWED_SORT_FIELDS)[number];

  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc';
}

class GetMerchantListQueryParamsDto {
  @ValidateNested()
  @Type(() => PaginationQueryDto)
  @IsOptional()
  pagination?: PaginationQueryDto;

  @ValidateNested()
  @Type(() => FilterQueryDto)
  @IsOptional()
  filter?: FilterQueryDto;

  @ValidateNested({ each: true })
  @Type(() => SortQueryDto)
  @IsOptional()
  sort?: SortQueryDto[];
}

@ApiTags('merchant')
@Controller()
export class GetMerchantListController {
  constructor(private readonly query: GetMerchantListQuery) {}

  @ApiOperation({ summary: 'Get merchant list by user' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiQuery({ name: 'pagination.page', required: false, example: 1 })
  @ApiQuery({ name: 'pagination.size', required: false, example: 20 })
  @ApiQuery({ name: 'filter.status', required: false, enum: MerchantStatus })
  @ApiQuery({ name: 'sort[0].field', required: false, enum: ALLOWED_SORT_FIELDS })
  @ApiQuery({ name: 'sort[0].order', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Merchant list fetched successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get('v1/merchant/list')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Req() request: Request & { userId?: number },
    @SearchableQuery(GetMerchantListQueryParamsDto) searchable?: GetMerchantListQueryParamsDto,
  ) {
    const requestTimestamp = occurredAt ? dayjs(occurredAt).toDate() : new Date();
    const tokenUserId = request.userId;
    if (!tokenUserId) throw oops('Unauthorized', ReturnCode.ClientError, 401);

    const queryDto: GetMerchantListQueryDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        occurredAt: requestTimestamp,
        type: 'query',
        name: DomainQuery.Merchant_List,
      },
      payload: {
        userId: tokenUserId,
        ...(searchable ?? {}),
      },
    };

    const result = await this.query.execute(queryDto);
    return result;
  }
}
