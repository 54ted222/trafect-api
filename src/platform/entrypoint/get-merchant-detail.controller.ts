import { Controller, Get, Headers, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, Min } from 'class-validator';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import dayjs from 'dayjs';

import { DomainQuery } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import { GetMerchantDetailQuery, GetMerchantDetailQueryDto } from '../application/get-merchant-detail.query';

class GetMerchantDetailQueryPayload {
  @ApiProperty({ name: 'id', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  id: number;
}

@ApiTags('merchant')
@Controller()
export class GetMerchantDetailController {
  constructor(private readonly query: GetMerchantDetailQuery) {}

  @ApiOperation({ summary: 'Get merchant detail' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiResponse({ status: 200, description: 'Merchant detail fetched successfully' })
  @ApiResponse({ status: 404, description: 'Merchant not found' })
  @Get('v1/merchant/detail')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Req() request: Request & { userId?: number },
    @Query() query: GetMerchantDetailQueryPayload,
  ) {
    const requestTimestamp = occurredAt ? dayjs(occurredAt).toDate() : new Date();
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const queryDto: GetMerchantDetailQueryDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        occurredAt: requestTimestamp,
        type: 'query',
        name: DomainQuery.Merchant_Detail,
      },
      payload: {
        userId: tokenUserId,
        merchantId: query.id,
      },
    };

    const result = await this.query.execute(queryDto);
    return result;
  }
}
