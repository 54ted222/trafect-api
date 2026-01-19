import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { TokenModel } from '../domain/token.model';
import { CreateTokenRepo } from '../infrastructure/create-token-model.repo';
import { DeleteExpiredTokenModelsRepo } from '../infrastructure/delete-expired-token-models.repo';
import { FindTokenModelByUserIdRepo } from '../infrastructure/find-token-model-by-user-id.repo';
import { RevokeTokenModelsRepo } from '../infrastructure/revoke-token-models.repo';
import { JwtTokenService } from './jwt-token.service';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtTokenService: JwtTokenService,
    private readonly createTokenRepo: CreateTokenRepo,
    private readonly findTokenModelByUserIdRepo: FindTokenModelByUserIdRepo,
    private readonly revokeTokenModelsRepo: RevokeTokenModelsRepo,
    private readonly deleteExpiredTokenModelsRepo: DeleteExpiredTokenModelsRepo,
  ) {}

  async cleanUpExpiredTokens(manager?: EntityManager): Promise<number> {
    return this.deleteExpiredTokenModelsRepo.deleteExpired(new Date(), manager);
  }

  async createLoginTokens(userId: number, device: string, manager?: EntityManager) {
    await this.revokeTokenModelsRepo.revoke({ userId: userId, device }, manager);
    const refresh = await this.jwtTokenService.createToken(userId, 'refresh', device);
    const access = await this.jwtTokenService.createToken(userId, 'access', device);

    const session = await this.createTokenRepo.create(
      {
        sessionToken: refresh.token,
        device: device,
        userId: userId,
        payload: {},
        expiresAt: refresh.expiresAt,
      },
      manager,
    );

    return { accessToken: access.token, refreshToken: refresh.token, session };
  }

  async createAccessToken(refreshToken: string, device: string = 'web', manager?: EntityManager): Promise<string> {
    const payload = await this.jwtTokenService.verifyToken(refreshToken, 'refresh', device);

    const session = await this.findTokenModelByUserIdRepo.findByUserId(payload.userId, manager);

    if (!session || session.reflashToken !== refreshToken) {
      throw oops('Session 無效', ReturnCode.UserInvalidCredentials, 401);
    }

    if (session.device !== device) {
      throw oops('Session 裝置不符', ReturnCode.UserInvalidCredentials, 401);
    }

    if (session.revokedAt || session.expiresAt <= new Date()) {
      throw oops('Session 已過期', ReturnCode.UserInvalidCredentials, 401);
    }

    const access = await this.jwtTokenService.createToken(payload.userId, 'access', device);
    return access.token;
  }

  async verifyAccessToken(token: string, device?: string): Promise<{ userId: number }> {
    const info = await this.jwtTokenService.verifyToken(token, 'access', device);
    return { userId: info.userId };
  }

  async ensureSessionExists(userId: number, manager?: EntityManager): Promise<TokenModel> {
    const existing = await this.findTokenModelByUserIdRepo.findByUserId(userId, manager);

    // 如果 session 已存在，要多做幾項檢查，確保 session 有效且屬於同一使用者
    if (!existing) {
      throw oops('沒有Session', ReturnCode.UserInvalidCredentials, 401);
    }
    if (existing.revokedAt || existing.expiresAt <= new Date()) {
      throw oops('Session過期', ReturnCode.UserInvalidCredentials, 401);
    }
    return existing.toModel();
  }
}
