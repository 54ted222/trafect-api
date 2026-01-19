import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { SignJWT, jwtVerify } from 'jose';

import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { SessionType } from '../domain/token.model';
import { ValueSecurity } from '../../user/domain/value-protection.value';

type SessionJwtPayload = {
  userId: string;
  device: string;
  type: SessionType;
};

@Injectable()
export class JwtTokenService {
  constructor(private readonly configService: ConfigService) {}

  async verifyToken(token: string, expectedType: SessionType, device?: string) {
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

  async createToken(userId: number, type: SessionType, device: string) {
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
    const payload = await this.verifyToken(token, type);
    if (payload.userId !== userId) {
      throw oops('Token 簽發失敗', ReturnCode.ServerError, 500).withDebug({ msg: '理論上不可能' });
    }
    return { token, expiresAt: payload.expiresAt };
  }
}
