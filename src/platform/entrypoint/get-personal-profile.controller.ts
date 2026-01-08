import { Controller, Get, Headers, Req, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import { Request } from 'express';

import { DomainQuery } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';
import { JwtAuthGuard, JwtAuthPayload } from '../../common/entrypoint/jwt-auth.guard';

import { GetPersonalProfileQuery, GetPersonalProfileQueryDto } from '../application/get-personal-profile.query';

@ApiTags('personal')
@Controller()
export class GetPersonalProfileController {
  constructor(private readonly query: GetPersonalProfileQuery) {}

  @ApiOperation({ summary: 'Get personal profile by userId' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-timestamp', required: false })
  @ApiResponse({ status: 200, description: 'Personal profile fetched successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @Get('v1/personal/profile')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-timestamp') timestamp: string,
    @Req() request: Request & { user?: JwtAuthPayload },
  ) {
    const tokenUserId = request.user?.sub ?? request.user?.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const queryDto: GetPersonalProfileQueryDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        timestamp: timestamp ?? new Date().toISOString(),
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
