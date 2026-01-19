import { Body, Controller, Post, Headers } from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiBody, ApiHeader, ApiOperation, ApiResponse, ApiTags, ApiProperty } from '@nestjs/swagger';
import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';

import { LoginUserCommand, LoginCommandDto, LoginResultDto } from '../application/login.command';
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
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiBody({ type: LoginRequestPayload })
  @ApiResponse({ status: 200, description: 'Login successfully', type: LoginResultDto })
  @ApiResponse({ status: 400, description: 'Validation failed', type: ResultBaseDto })
  @Post('v1/platform/auth/sign-in')
  async execute(
    @Headers('x-request-id') requestId: string,
    @Headers('x-occurred-at') occurredAt: string,
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Body() body: LoginRequestPayload,
  ): Promise<LoginResultDto> {
    const commandDto: LoginCommandDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'command',
        name: DomainCommand.User_Login,
      },
      payload: body,
    };

    const result = await this.command.execute(commandDto);
    return result;
  }
}
