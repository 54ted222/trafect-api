import { Body, Controller, Post, Headers, UsePipes, ValidationPipe } from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { ApiBody, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiProperty } from '@nestjs/swagger';
import { randomUUID } from 'crypto';

import { DomainCommand } from '../../common/application/domain-enum';

import { LoginUserCommand, LoginCommandDto } from '../application/login.command';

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
}

@ApiTags('auth')
@Controller()
export class LoginController {
  constructor(private readonly command: LoginUserCommand) {}

  @ApiOperation({ summary: 'Login with email and password' })
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-timestamp', required: false })
  @ApiBody({ type: LoginRequestPayload })
  @ApiResponse({ status: 200, description: 'Login successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @Post('v1/auth/login')
  @UsePipes(new ValidationPipe({ transform: true }))
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-timestamp') timestamp: string,
    @Body() body: LoginRequestPayload,
  ) {
    const commandDto: LoginCommandDto = {
      metadata: {
        requestId: requestId ?? randomUUID(),
        timestamp: timestamp ?? new Date().toISOString(),
        type: 'command',
        name: DomainCommand.User_Login,
      },
      payload: body,
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
