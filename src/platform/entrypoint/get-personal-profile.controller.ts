import { Controller, Get, Headers, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import dayjs from 'dayjs';

import { DomainQuery } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import { GetPersonalProfileQuery, GetPersonalProfileQueryDto } from '../application/get-personal-profile.query';

@ApiTags('personal')
@Controller()
export class GetPersonalProfileController {
  constructor(private readonly query: GetPersonalProfileQuery) {}

  @ApiOperation({ summary: 'Get personal profile by userId' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-create-at', required: false })
  @ApiResponse({ status: 200, description: 'Personal profile fetched successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @Get('v1/personal/profile')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-create-at') createdAt: string,
    @Req() request: Request & { userId?: number },
  ) {
    const requestTimestamp = createdAt ? dayjs(createdAt).toDate() : new Date();
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const queryDto: GetPersonalProfileQueryDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        createdAt: requestTimestamp,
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
