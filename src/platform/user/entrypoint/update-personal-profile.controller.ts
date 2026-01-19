import { Body, Controller, Headers, Put, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiPropertyOptional,
  ApiProperty,
} from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Request } from 'express';
import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';

import { DomainCommand } from '../../../common/application/domain-enum';
import { ReturnCode } from '../../../common/application/return-code';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';
import { oops } from '../../../common/application/exception';
import { JwtAuthGuard } from '../../../common/entrypoint/jwt-auth.guard';
import {
  UpdatePersonalProfileCommand,
  UpdatePersonalProfileCommandDto,
  UpdatePersonalProfileResultDto,
} from '../application/update-personal-profile.command';

class UpdatePersonalProfilePayload {
  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  version: number;

  @ApiPropertyOptional({ example: '+886912345678' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'Ted' })
  @IsOptional()
  @IsString()
  nickName?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}

@ApiTags('personal')
@Controller()
export class UpdatePersonalProfileController {
  constructor(private readonly command: UpdatePersonalProfileCommand) {}

  @ApiOperation({ summary: 'Update personal profile by userId' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiBody({ type: UpdatePersonalProfilePayload })
  @ApiResponse({
    status: 200,
    description: 'Personal profile updated successfully',
    type: UpdatePersonalProfileResultDto,
  })
  @ApiResponse({ status: 400, description: 'Validation failed', type: ResultBaseDto })
  @ApiResponse({ status: 404, description: 'User not found', type: ResultBaseDto })
  @Put('v1/platform/self/detail')
  @UseGuards(JwtAuthGuard)
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Req() request: Request & { userId?: number },
    @Body() body: UpdatePersonalProfilePayload,
  ): Promise<UpdatePersonalProfileResultDto> {
    const tokenUserId = request.userId;
    if (!tokenUserId) {
      throw oops('Unauthorized', ReturnCode.ClientError, 401);
    }

    const commandDto: UpdatePersonalProfileCommandDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'command',
        name: DomainCommand.User_UpdateProfile,
      },
      payload: {
        userId: tokenUserId,
        ...body,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
