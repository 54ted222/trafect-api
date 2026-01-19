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
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Request } from 'express';

import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';
import { JwtAuthGuard } from '../../../common/entrypoint/jwt-auth.guard';
import { DomainCommand } from '../../../common/application/domain-enum';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { SignOutCommand, SignOutCommandDto, SignOutResultDto } from '../application/sign-out.command';

class SignOutPayload {
  @ApiProperty({ example: 'refresh-token' })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;

  @ApiPropertyOptional({ example: 'ios:device-id' })
  @IsString()
  @IsOptional()
  device?: string;
}

@ApiTags('auth')
@Controller()
export class SignOutController {
  constructor(private readonly command: SignOutCommand) {}

  @ApiOperation({ summary: 'Sign out current session' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiBody({ type: SignOutPayload })
  @ApiResponse({ status: 200, description: 'Signed out successfully', type: SignOutResultDto })
  @ApiResponse({ status: 401, description: 'Unauthorized', type: ResultBaseDto })
  @Post('v1/platform/auth/sign-out')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Req() request: Request & { userId?: number },
    @Body() body: SignOutPayload,
  ): Promise<SignOutResultDto> {
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: SignOutCommandDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'command',
        name: DomainCommand.User_SignOut,
      },
      payload: {
        refreshToken: body.refreshToken,
        device: body.device,
        userId: tokenUserId,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
