import { Body, Controller, Post, Headers } from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { resolveRequestMetadata } from '../../../common/entrypoint/request-metadata.util';
import { ResultBaseDto } from '../../../common/entrypoint/result-base.dto';

import { DomainCommand } from '../../../common/application/domain-enum';

import { RegisterUserCommand, RegisterCommandDto, RegisterResultDto } from '../application/register.command';

//  定義 {Action}CommandPayload
class RegisterRequestPayload {
  // 使用 class-validator 進行驗證
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;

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

// 定義 Controller，不要在 Controller 定義 path 參數
@ApiTags('users')
@Controller()
export class RegisterController {
  // 注入 Command
  constructor(private readonly command: RegisterUserCommand) {}

  @ApiOperation({ summary: 'Register a new user' })
  @ApiHeader({ name: 'x-request-id', required: false })
  @ApiHeader({ name: 'x-occurred-at', required: false })
  @ApiHeader({ name: 'x-correlation-id', required: false })
  @ApiHeader({ name: 'x-causation-id', required: false })
  @ApiBody({ type: RegisterRequestPayload })
  @ApiResponse({ status: 201, description: 'User registered successfully', type: RegisterResultDto })
  @ApiResponse({ status: 400, description: 'Validation failed', type: ResultBaseDto })
  @Post('v1/platform/auth/sign-up') //  完整的 endpoint path
  async execute(
    @Headers('x-request-id') requestId: string, //  從 header 獲取 requestId
    @Headers('x-occurred-at') occurredAt: string, //  從 header 獲取 timestamp
    @Headers('x-correlation-id') correlationId: string,
    @Headers('x-causation-id') causationId: string,
    @Body() body: RegisterRequestPayload,
  ): Promise<RegisterResultDto> {
    // 建立 command
    const commandDto: RegisterCommandDto = {
      metadata: {
        ...resolveRequestMetadata({ requestId, occurredAt, correlationId, causationId }),
        type: 'command',
        name: DomainCommand.User_Register,
      },
      payload: body,
    };

    // 執行 use case
    const result = await this.command.execute(commandDto);
    return result;
  }
}
