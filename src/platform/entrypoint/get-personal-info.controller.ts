import { Controller, Get, Headers, Param, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiParam } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { randomUUID } from 'crypto';

import { DomainQuery } from '../../common/application/domain-enum';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import { GetPersonalInfoQuery, GetPersonalInfoQueryDto } from '../application/get-personal-info.query';

class PersonalInfoParams {
  @IsString()
  @IsNotEmpty()
  userId: string;
}

@ApiTags('personal')
@Controller()
export class GetPersonalInfoController {
  constructor(private readonly query: GetPersonalInfoQuery) {}

  @ApiOperation({ summary: 'Get personal info by userId' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-timestamp', required: false })
  @ApiParam({ name: 'userId', required: true })
  @ApiResponse({ status: 200, description: 'Personal info fetched successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @Get('v1/personal/:userId')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-timestamp') timestamp: string,
    @Param() params: PersonalInfoParams,
  ) {
    const queryDto: GetPersonalInfoQueryDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        timestamp: timestamp ?? new Date().toISOString(),
        type: 'query',
        name: DomainQuery.User_Profile,
      },
      payload: {
        userId: params.userId,
      },
    };

    const result = await this.query.execute(queryDto);
    return result;
  }
}
