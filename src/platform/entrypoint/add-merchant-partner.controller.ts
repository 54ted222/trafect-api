import { Body, Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, Min } from 'class-validator';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import dayjs from 'dayjs';

import { DomainCommand } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import { AddMerchantPartnerCommand, AddMerchantPartnerCommandDto } from '../application/add-merchant-partner.command';

class AddMerchantPartnerPayload {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  merchantId: number;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  userId: number;
}

@ApiTags('merchant')
@Controller()
export class AddMerchantPartnerController {
  constructor(private readonly command: AddMerchantPartnerCommand) {}

  @ApiOperation({ summary: 'Add merchant partner' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiBody({ type: AddMerchantPartnerPayload })
  @ApiResponse({ status: 200, description: 'Merchant partner added successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @Post('v1/merchant/partner/add')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Req() request: Request & { userId?: number },
    @Body() body: AddMerchantPartnerPayload,
  ) {
    const requestTimestamp = occurredAt ? dayjs(occurredAt).toDate() : new Date();
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: AddMerchantPartnerCommandDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        occurredAt: requestTimestamp,
        type: 'command',
        name: DomainCommand.Merchant_AddPartner,
      },
      payload: {
        userId: tokenUserId,
        merchantId: body.merchantId,
        partnerUserId: body.userId,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
