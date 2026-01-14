import { Controller, Delete, Headers, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, Min } from 'class-validator';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import dayjs from 'dayjs';

import { DomainCommand } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import {
  RemoveMerchantPartnerCommand,
  RemoveMerchantPartnerCommandDto,
} from '../application/remove-merchant-partner.command';

class RemoveMerchantPartnerQuery {
  @ApiProperty({ name: 'id', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  id: number;

  @ApiProperty({ name: 'userId', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  userId: number;
}

@ApiTags('merchant')
@Controller()
export class RemoveMerchantPartnerController {
  constructor(private readonly command: RemoveMerchantPartnerCommand) {}

  @ApiOperation({ summary: 'Remove merchant partner' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiResponse({ status: 200, description: 'Merchant partner removed successfully' })
  @Delete('v1/merchant/partner/remove')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Req() request: Request & { userId?: number },
    @Query() query: RemoveMerchantPartnerQuery,
  ) {
    const requestTimestamp = occurredAt ? dayjs(occurredAt).toDate() : new Date();
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: RemoveMerchantPartnerCommandDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        occurredAt: requestTimestamp,
        type: 'command',
        name: DomainCommand.Merchant_RemovePartner,
      },
      payload: {
        userId: tokenUserId,
        merchantId: query.id,
        partnerUserId: query.userId,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
