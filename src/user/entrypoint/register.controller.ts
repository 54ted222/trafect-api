import { Body, Controller, Post, Headers, UsePipes, ValidationPipe } from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { v4 as uuidv4 } from 'uuid';

import { DomainCommand } from '../../common/application/domain-enum';

import { RegisterUserCommand, RegisterCommandDto } from '../application/register.command';

//  定義 {Action}CommandPayload
class RegisterRequestPayload {
  // 使用 class-validator 進行驗證
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  nickName?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;
}

// 定義 Controller，不要在 Controller 定義 path 參數
@Controller()
export class RegisterController {
  // 注入 Command
  constructor(private readonly command: RegisterUserCommand) {}

  @Post('v1/users/register') //  完整的 endpoint path
  @UsePipes(new ValidationPipe({ transform: true })) // 使用 ValidationPipe 進行驗證和轉換
  async execute(
    @Headers('x-request-id') requestId: string, //  從 header 獲取 requestId
    @Headers('x-timestamp') timestamp: string, //  從 header 獲取 timestamp
    @Body() body: RegisterRequestPayload,
  ) {
    // 建立 command
    const commandDto: RegisterCommandDto = {
      metadata: {
        requestId: requestId ?? uuidv4(),
        timestamp: timestamp ?? new Date().toISOString(),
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
