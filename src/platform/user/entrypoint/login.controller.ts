import { Body, Controller, Post, Headers } from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiBody, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiProperty } from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import dayjs from 'dayjs';

import { LoginUserCommand, LoginCommandDto } from '../application/login.command';
import { DomainCommand } from '../../../common/application/domain-enum';

class LoginRequestPayload {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @ApiProperty({ example: 'ios:device-id', required: false })
  @IsString()
  @IsOptional()
  device?: string;
}

@ApiTags('auth')
@Controller()
export class LoginController {
  constructor(private readonly command: LoginUserCommand) {}

  @ApiOperation({ summary: 'Login with email and password' })
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiBody({ type: LoginRequestPayload })
  @ApiResponse({ status: 200, description: 'Login successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @Post('v1/auth/login')
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Body() body: LoginRequestPayload,
  ) {
    const requestTimestamp = occurredAt ? dayjs(occurredAt).toDate() : new Date();

    const commandDto: LoginCommandDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        occurredAt: requestTimestamp,
        type: 'command',
        name: DomainCommand.User_Login,
      },
      payload: body,
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
