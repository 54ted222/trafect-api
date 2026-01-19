import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Request } from 'express';

import { oops } from '../application/exception';
import { ReturnCode } from '../application/return-code';
import { TokenFacade } from '../../platform/token/entrypoint/token.facade';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokenFacade: TokenFacade) {}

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

    try {
      const tokenInfo = await this.tokenFacade.verifyAccessToken(token);
      const tokenUserId = tokenInfo.userId;

      const paramsUserId = request.params?.userId;
      if (paramsUserId !== undefined) {
        const paramsUserIdNumber = Number(paramsUserId);
        if (!Number.isFinite(paramsUserIdNumber) || paramsUserIdNumber !== tokenUserId) {
          throw oops('無權限', ReturnCode.ClientError, 403);
        }
      }

      (request as Request & { userId?: number }).userId = tokenUserId;
      return true;
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw oops('未授權', ReturnCode.ClientError, 401);
    }
  }
}
