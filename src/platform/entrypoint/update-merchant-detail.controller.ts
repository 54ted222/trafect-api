import { Body, Controller, Headers, Put, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import dayjs from 'dayjs';

import { DomainCommand } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import {
  UpdateMerchantDetailCommand,
  UpdateMerchantDetailCommandDto,
} from '../application/update-merchant-detail.command';

class UpdateMerchantDetailPayload {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  merchantId: number;

  @ApiPropertyOptional({ example: 'Merchant Name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Merchant description' })
  @IsOptional()
  @IsString()
  description?: string;
}

@ApiTags('merchant')
@Controller()
export class UpdateMerchantDetailController {
  constructor(private readonly command: UpdateMerchantDetailCommand) {}

  @ApiOperation({ summary: 'Update merchant detail' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiBody({ type: UpdateMerchantDetailPayload })
  @ApiResponse({ status: 200, description: 'Merchant detail updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @Put('v1/merchant/detail')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Req() request: Request & { userId?: number },
    @Body() body: UpdateMerchantDetailPayload,
  ) {
    const requestTimestamp = occurredAt ? dayjs(occurredAt).toDate() : new Date();
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: UpdateMerchantDetailCommandDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        occurredAt: requestTimestamp,
        type: 'command',
        name: DomainCommand.Merchant_UpdateDetail,
      },
      payload: {
        userId: tokenUserId,
        merchantId: body.merchantId,
        name: body.name,
        description: body.description,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
