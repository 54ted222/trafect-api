import { Controller, Get, Headers, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';
import { JwtAuthGuard } from '../../../common/entrypoint/jwt-auth.guard';
import { DomainQuery } from '../../../common/application/domain-enum';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import {
  GetPersonalSummaryQuery,
  GetPersonalSummaryQueryDto,
  GetPersonalSummaryResultDto,
} from '../application/get-personal-summary.query';

@ApiTags('personal')
@Controller()
export class GetPersonalSummaryController {
  constructor(private readonly query: GetPersonalSummaryQuery) {}

  @ApiOperation({ summary: 'Get personal summary by userId' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiResponse({ status: 200, description: 'Personal summary fetched successfully', type: GetPersonalSummaryResultDto })
  @ApiResponse({ status: 404, description: 'User not found', type: ResultBaseDto })
  @Get('v1/platform/self/summary')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Req() request: Request & { userId?: number },
  ): Promise<GetPersonalSummaryResultDto> {
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const queryDto: GetPersonalSummaryQueryDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'query',
        name: DomainQuery.User_Summary,
      },
      payload: {
        userId: tokenUserId,
      },
    };

    const result = await this.query.execute(queryDto);
    return result;
  }
}
