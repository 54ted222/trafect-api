import { Body, Controller, Headers, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';
import { DomainCommand } from '../../../common/application/domain-enum';
import {
  RefreshTokenCommand,
  RefreshTokenCommandDto,
  RefreshTokenResultDto,
} from '../application/refresh-token.command';

class RefreshTokenPayload {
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
export class RefreshTokenController {
  constructor(private readonly command: RefreshTokenCommand) {}

  @ApiOperation({ summary: 'Refresh access token' })
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiBody({ type: RefreshTokenPayload })
  @ApiResponse({ status: 200, description: 'Access token refreshed successfully', type: RefreshTokenResultDto })
  @ApiResponse({ status: 400, description: 'Validation failed', type: ResultBaseDto })
  @Post('v1/platform/auth/refresh')
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Body() body: RefreshTokenPayload,
  ): Promise<RefreshTokenResultDto> {
    const commandDto: RefreshTokenCommandDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'command',
        name: DomainCommand.User_RefreshToken,
      },
      payload: {
        refreshToken: body.refreshToken,
        device: body.device,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
