import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { jwtVerify, JWTPayload } from 'jose';

import { oops } from '../application/exception';
import { ReturnCode } from '../application/return-code';

export interface JwtAuthPayload extends JWTPayload {
  sub?: string;
  userId?: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization ?? '';

    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      throw oops('未授權', ReturnCode.ClientError, 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw oops('未授權', ReturnCode.ClientError, 401);
    }

    const secret = this.configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw oops('JWT_SECRET 未設定', ReturnCode.ServerError, 500);
    }

    try {
      const secretKey = new TextEncoder().encode(secret);
      const { payload } = await jwtVerify<JwtAuthPayload>(token, secretKey, {
        algorithms: ['HS256'],
      });
      const tokenUserId = payload.sub ?? payload.userId;
      if (!tokenUserId) {
        throw oops('Token 無效', ReturnCode.ClientError, 401);
      }

      const paramsUserId = request.params?.userId;
      if (paramsUserId && paramsUserId !== tokenUserId) {
        throw oops('無權限', ReturnCode.ClientError, 403);
      }

      (request as Request & { user?: JwtAuthPayload }).user = payload;
      return true;
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('未授權', ReturnCode.ClientError, 401);
    }
  }
}
