import { Body, Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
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
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import { Type } from 'class-transformer';
import dayjs from 'dayjs';

import { DomainCommand } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import { CreateMerchantCommand, CreateMerchantCommandDto } from '../application/create-merchant.command';
import { MerchantInfo, MerchantInfoType } from '../domain/merchant.model';

class MerchantInfoPayload {
  @ApiProperty({ example: 'corporate' })
  @IsEnum(MerchantInfoType)
  @IsNotEmpty()
  type: MerchantInfoType;

  @ApiProperty({ example: '12345678' })
  @IsString()
  @IsNotEmpty()
  taxId: string;

  @ApiProperty({ example: 'Acme Corp' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'contact@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '+886912345678' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: '台北市中山區' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'https://example.com' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: 'Additional info' })
  @IsOptional()
  @IsString()
  additionalInfo?: string;
}

class CreateMerchantPayload {
  @ApiProperty({ example: 'Merchant Name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Merchant description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: MerchantInfoPayload })
  @ValidateNested()
  @Type(() => MerchantInfoPayload)
  info: MerchantInfo;
}

@ApiTags('merchant')
@Controller()
export class CreateMerchantController {
  constructor(private readonly command: CreateMerchantCommand) {}

  @ApiOperation({ summary: 'Create merchant' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiBody({ type: CreateMerchantPayload })
  @ApiResponse({ status: 200, description: 'Merchant created successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @Post('v1/merchant/create')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Req() request: Request & { userId?: number },
    @Body() body: CreateMerchantPayload,
  ) {
    const requestTimestamp = occurredAt ? dayjs(occurredAt).toDate() : new Date();

    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: CreateMerchantCommandDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        occurredAt: requestTimestamp,
        type: 'command',
        name: DomainCommand.Merchant_Create,
      },
      payload: {
        userId: tokenUserId,
        name: body.name,
        description: body.description,
        info: body.info,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
