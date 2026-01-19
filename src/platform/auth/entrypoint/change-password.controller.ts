import { Body, Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { Request } from 'express';

import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';
import { JwtAuthGuard } from '../../../common/entrypoint/jwt-auth.guard';
import { DomainCommand } from '../../../common/application/domain-enum';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import {
  ChangePasswordCommand,
  ChangePasswordCommandDto,
  ChangePasswordResultDto,
} from '../application/change-password.command';

class ChangePasswordPayload {
  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  version: number;

  @ApiProperty({ example: 'old-secret' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  oldPassword: string;

  @ApiProperty({ example: 'new-secret' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  newPassword: string;
}

@ApiTags('auth')
@Controller()
export class ChangePasswordController {
  constructor(private readonly command: ChangePasswordCommand) {}

  @ApiOperation({ summary: 'Change password with old password' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiBody({ type: ChangePasswordPayload })
  @ApiResponse({ status: 200, description: 'Password changed successfully', type: ChangePasswordResultDto })
  @ApiResponse({ status: 400, description: 'Validation failed', type: ResultBaseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized', type: ResultBaseDto })
  @Post('v1/platform/auth/change-password')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Req() request: Request & { userId?: number },
    @Body() body: ChangePasswordPayload,
  ): Promise<ChangePasswordResultDto> {
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: ChangePasswordCommandDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'command',
        name: DomainCommand.User_ChangePassword,
      },
      payload: {
        userId: tokenUserId,
        version: body.version,
        oldPassword: body.oldPassword,
        newPassword: body.newPassword,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
