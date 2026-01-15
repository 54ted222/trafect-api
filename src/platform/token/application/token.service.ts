import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { SignJWT, jwtVerify } from 'jose';
import { EntityManager } from 'typeorm';

import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { TokenModel, SessionType } from '../domain/token.model';
import { ValueSecurity } from '../../user/domain/value-protection.value';
import { CreateTokenRepo } from '../infrastructure/create-token-model.repo';
import { DeleteExpiredTokenModelsRepo } from '../infrastructure/delete-expired-token-models.repo';
import { FindTokenModelByUserIdRepo } from '../infrastructure/find-token-model-by-user-id.repo';
import { RevokeTokenModelsRepo } from '../infrastructure/revoke-token-models.repo';

type SessionJwtPayload = {
  userId: string;
  device: string;
  type: SessionType;
};

@Injectable()
export class TokenService {
  constructor(
    private readonly configService: ConfigService,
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
    const refresh = await this.createToken(userId, 'refresh', device);
    const access = await this.createToken(userId, 'access', device);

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
    const payload = await this.verifyToken(refreshToken, 'refresh', device);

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

    const access = await this.createToken(payload.userId, 'access', device);
    return access.token;
  }

  async verifyAccessToken(token: string, device?: string): Promise<{ userId: number }> {
    const info = await this.verifyToken(token, 'access', device);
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

  private async verifyToken(token: string, expectedType: SessionType, device?: string) {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');

    // 驗證 JWT 簽名與有效性
    const { payload } = await jwtVerify<SessionJwtPayload>(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
    });

    // 驗證 token 類型
    if (payload.type !== expectedType) throw oops('Token 無效', ReturnCode.UserInvalidCredentials, 401);

    // 驗證 device 是可選的，共用的 API 不需要驗證 device
    if (device && payload.device !== device) throw oops('Token 無效', ReturnCode.UserInvalidCredentials, 401);

    // 確認 userId 存在
    if (!payload.userId) throw oops('Token 無效', ReturnCode.UserInvalidCredentials, 401);

    // 解密 userId
    const security = ValueSecurity.create({ key: secret });
    const decrypted = await security.decrypt(payload.userId);
    const userId = Number(decrypted.value);

    // 確認 userId 是有效的數字
    if (!Number.isFinite(userId)) throw oops('Token 無效', ReturnCode.UserInvalidCredentials, 401);
    // 確認 userId 大於 0
    if (userId <= 0) throw oops('Token 無效', ReturnCode.UserInvalidCredentials, 401);
    // 確認 exp 存在
    if (!payload.exp) throw oops('Token 無效', ReturnCode.UserInvalidCredentials, 401);

    // 確認 token 未過期
    const expiresAt = dayjs.unix(payload.exp).toDate();
    if (dayjs().isAfter(expiresAt)) {
      throw oops('Token 已過期', ReturnCode.UserInvalidCredentials, 401).withDebug({
        msg: '理論上不可能，jwtVerify會檢查',
      });
    }
    return { userId, device: payload.device, type: payload.type, expiresAt };
  }

  private async createToken(userId: number, type: SessionType, device: string) {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');
    const security = ValueSecurity.create({ key: secret });
    const encrypted = await security.encrypt(String(userId));
    const protectedUserId = encrypted.value;

    const expiresIn =
      type === 'access'
        ? (this.configService.get<string>('JWT_EXPIRES_IN') ?? '1h')
        : (this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d');

    // 簽發 JWT
    const jwt = new SignJWT({ userId: protectedUserId, device, type })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setSubject(protectedUserId)
      .setExpirationTime(expiresIn);
    const token = await jwt.sign(new TextEncoder().encode(secret));

    // 驗證剛簽發的 token（理論上不可能失敗）
    const ply = await this.verifyToken(token, type);
    if (ply.userId !== userId) {
      throw oops('Token 簽發失敗', ReturnCode.ServerError, 500).withDebug({ msg: '理論上不可能' });
    }
    return { token, expiresAt: ply.expiresAt };
  }
}
