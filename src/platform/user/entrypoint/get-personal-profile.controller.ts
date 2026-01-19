import { Controller, Get, Headers, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';

import {
  GetPersonalProfileQuery,
  GetPersonalProfileQueryDto,
  GetPersonalProfileResultDto,
} from '../application/get-personal-profile.query';
import { JwtAuthGuard } from '../../../common/entrypoint/jwt-auth.guard';
import { DomainQuery } from '../../../common/application/domain-enum';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';

@ApiTags('personal')
@Controller()
export class GetPersonalProfileController {
  constructor(private readonly query: GetPersonalProfileQuery) {}

  @ApiOperation({ summary: 'Get personal profile by userId' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiResponse({ status: 200, description: 'Personal profile fetched successfully', type: GetPersonalProfileResultDto })
  @ApiResponse({ status: 404, description: 'User not found', type: ResultBaseDto })
  @Get('v1/platform/self/detail')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Req() request: Request & { userId?: number },
  ): Promise<GetPersonalProfileResultDto> {
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const queryDto: GetPersonalProfileQueryDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'query',
        name: DomainQuery.User_Profile,
      },
      payload: {
        userId: tokenUserId,
      },
    };

    const result = await this.query.execute(queryDto);
    return result;
  }
}
