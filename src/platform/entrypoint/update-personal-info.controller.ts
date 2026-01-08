import { Body, Controller, Headers, Param, Patch, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { randomUUID } from 'crypto';

import { DomainCommand } from '../../common/application/domain-enum';
import { JwtAuthGuard } from '../../common/entrypoint/jwt-auth.guard';

import { UpdatePersonalInfoCommand, UpdatePersonalInfoCommandDto } from '../application/update-personal-info.command';

class PersonalInfoParams {
  @IsString()
  @IsNotEmpty()
  userId: string;
}

class UpdatePersonalInfoPayload {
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
export class UpdatePersonalInfoController {
  constructor(private readonly command: UpdatePersonalInfoCommand) {}

  @ApiOperation({ summary: 'Update personal info by userId' })
  @ApiBearerAuth()
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-timestamp', required: false })
  @ApiParam({ name: 'userId', required: true })
  @ApiBody({ type: UpdatePersonalInfoPayload })
  @ApiResponse({ status: 200, description: 'Personal info updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @Patch('v1/personal/:userId')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-timestamp') timestamp: string,
    @Param() params: PersonalInfoParams,
    @Body() body: UpdatePersonalInfoPayload,
  ) {
    const commandDto: UpdatePersonalInfoCommandDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        timestamp: timestamp ?? new Date().toISOString(),
        type: 'command',
        name: DomainCommand.User_UpdateProfile,
      },
      payload: {
        userId: params.userId,
        ...body,
      },
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
