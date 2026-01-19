import { Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';
import { JwtAuthGuard } from '../../../common/entrypoint/jwt-auth.guard';
import { DomainCommand } from '../../../common/application/domain-enum';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import {
  RevokeTokensCommand,
  RevokeTokensCommandDto,
  RevokeTokensResultDto,
} from '../application/revoke-tokens.command';

@ApiTags('auth')
@Controller()
export class RevokeTokensController {
  constructor(private readonly command: RevokeTokensCommand) {}

  @ApiOperation({ summary: 'Revoke all device sessions' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiResponse({ status: 200, description: 'Tokens revoked successfully', type: RevokeTokensResultDto })
  @ApiResponse({ status: 401, description: 'Unauthorized', type: ResultBaseDto })
  @Post('v1/platform/auth/revoke')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Req() request: Request & { userId?: number },
  ): Promise<RevokeTokensResultDto> {
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: RevokeTokensCommandDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'command',
        name: DomainCommand.User_RevokeTokens,
      },
      payload: {
        userId: tokenUserId,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
