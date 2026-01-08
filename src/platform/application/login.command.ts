import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { SignJWT } from 'jose';

import { IBaseUseCase, BaseType } from '../../common/application/base-type';
import { DomainCommand } from '../../common/application/domain-enum';
import { ReturnCode } from '../../common/application/return-code';
import { oops } from '../../common/application/exception';

import { FindUserByEmailRepo } from '../infrastructure/find-user-by-email.repo';

// Command Payload
export type LoginCommandPayload = {
  email: string;
  password: string;
};

// Command DTO
export class LoginCommandDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'command';
    name: DomainCommand.User_Login;
  };
  payload: LoginCommandPayload;
}

// Result Payload
export type LoginResultPayload = {
  userId: string;
  email: string;
  token: string;
};

// Result DTO
export class LoginResultDto implements BaseType {
  metadata: {
    requestId: string;
    timestamp: string;
    type: 'result';
    executionTimeMs: number;
    code: ReturnCode;
    message?: string;
    systemMessage?: string;
  };
  payload: LoginResultPayload;
}

@Injectable()
export class LoginUserCommand implements IBaseUseCase {
  constructor(
    private readonly findUserByEmailRepo: FindUserByEmailRepo,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: LoginCommandDto): Promise<LoginResultDto> {
    const startTime = Date.now();

    try {
      const user = await this.findUserByEmailRepo.findByEmail(command.payload.email);
      if (!user) {
        throw oops('無效的 Email', ReturnCode.UserInvalidEmail, 400);
      }

      if (!user.auth?.password) {
        throw oops('無效的密碼', ReturnCode.UserInvalidPassword, 400);
      }

      const isMatch = await bcrypt.compare(command.payload.password, user.auth.password);
      if (!isMatch) {
        throw oops('無效的密碼', ReturnCode.UserInvalidPassword, 400);
      }

      const executionTimeMs = Date.now() - startTime;
      const secret = this.configService.get<string>('JWT_SECRET');
      if (!secret) {
        throw oops('JWT_SECRET 未設定', ReturnCode.ServerError, 500);
      }

      const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN') ?? '1h';
      const token = await new SignJWT({
        email: user.email,
        userId: user.id,
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(user.id)
        .setIssuedAt()
        .setExpirationTime(expiresIn)
        .sign(new TextEncoder().encode(secret));

      return {
        metadata: {
          requestId: command.metadata.requestId,
          timestamp: new Date().toISOString(),
          type: 'result',
          executionTimeMs,
          code: ReturnCode.Success,
        },
        payload: {
          userId: user.id,
          email: user.email,
          token,
        },
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('登入失敗', ReturnCode.ServerError, 500);
    }
  }
}
