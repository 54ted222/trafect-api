import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { SignJWT, jwtVerify } from 'jose';
import { EntityManager } from 'typeorm';

import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { SessionModel, SessionType } from '../domain/session.model';
import { UserModel } from '../domain/user.model';
import { ValueSecurity } from '../domain/value-protection.value';
import { CreateSessionRepo } from '../infrastructure/create-session.repo';
import { DeleteExpiredSessionsRepo } from '../infrastructure/delete-expired-sessions.repo';
import { FindSessionByTokenRepo } from '../infrastructure/find-session-by-token.repo';
import { FindUserByIdRepo } from '../infrastructure/find-user-by-id.repo';
import { RevokeSessionsRepo } from '../infrastructure/revoke-sessions.repo';

type SessionJwtPayload = {
  userId: string;
  device?: string;
  type: SessionType;
  exp?: number;
  iat?: number;
  sub?: string;
  uid: number;
};

type CreateLoginTokensResult = {
  accessToken: string;
  refreshToken: string;
};

type JwtSignOptions = {
  subject?: string;
  expiresIn?: string;
};

@Injectable()
export class SessionService {
  constructor(
    private readonly configService: ConfigService,
    private readonly createSessionRepo: CreateSessionRepo,
    private readonly findSessionByTokenRepo: FindSessionByTokenRepo,
    private readonly revokeSessionsRepo: RevokeSessionsRepo,
    private readonly deleteExpiredSessionsRepo: DeleteExpiredSessionsRepo,
    private readonly findUserByIdRepo: FindUserByIdRepo,
  ) {}

  async createLoginTokens(user: UserModel, device?: string, manager?: EntityManager): Promise<CreateLoginTokensResult> {
    await this.revokeAllSessions({ userId: user.id, device }, manager);
    const refreshToken = await this.createToken(user, 'refresh', device, manager);
    const accessToken = await this.createToken(user, 'access', device, manager);

    return { accessToken, refreshToken };
  }

  async createAccessToken(refreshToken: string, manager?: EntityManager): Promise<string> {
    const payload = await this.verifyToken(refreshToken, 'refresh');
    const session = await this.findSessionByTokenRepo.findByToken(refreshToken, manager);
    if (!session || session.revokedAt || session.expiresAt <= new Date() || session.type !== 'refresh') {
      throw oops('未授權', ReturnCode.ClientError, 401);
    }

    const userId = payload.uid;
    if (!userId) {
      throw oops('Token 無效', ReturnCode.ClientError, 401);
    }
    if (session.userId !== userId) {
      throw oops('Token 無效', ReturnCode.ClientError, 401);
    }

    const user = await this.findUserByIdRepo.findById(userId, manager);
    if (!user) {
      throw oops('使用者不存在', ReturnCode.UserNotFound, 404);
    }

    const device = payload.device ?? session.device ?? undefined;
    return this.createToken(user, 'access', device, manager);
  }

  async verifyRefreshToken(token: string, device?: string): Promise<{ userId: number }> {
    const info = await this.verifyToken(token, 'refresh', device);

    return { userId: info.uid };
  }

  async verifyAccessToken(token: string, device?: string): Promise<{ userId: number }> {
    const info = await this.verifyToken(token, 'access', device);
    return { userId: info.uid };
  }

  async ensureSessionExists(token: string, manager?: EntityManager): Promise<SessionModel> {
    const payload = await this.verifyToken(token, 'access');
    const existing = await this.findSessionByTokenRepo.findByToken(token, manager);
    if (existing) {
      if (existing.revokedAt || existing.expiresAt <= new Date() || existing.type !== 'access') {
        throw oops('未授權', ReturnCode.ClientError, 401);
      }
      const rawUserId = payload.uid;
      if (rawUserId && existing.userId !== rawUserId) {
        throw oops('Token 無效', ReturnCode.ClientError, 401);
      }
      return existing.toModel();
    }

    const userId = payload.uid;
    if (!userId) {
      throw oops('未授權', ReturnCode.ClientError, 401);
    }

    if (!payload.exp) {
      throw oops('Token 無效', ReturnCode.ClientError, 401);
    }

    const created = await this.createSessionRepo.create(
      {
        sessionToken: token,
        userId,
        type: 'access',
        device: payload.device,
        payload,
        expiresAt: dayjs.unix(payload.exp).toDate(),
      },
      manager,
    );
    return created.toModel();
  }

  async revokeAllSessions(
    input: { userId: number; type?: SessionType; device?: string },
    manager?: EntityManager,
  ): Promise<number> {
    return this.revokeSessionsRepo.revoke(input, manager);
  }

  async cleanUpExpiredTokens(manager?: EntityManager): Promise<number> {
    return this.deleteExpiredSessionsRepo.deleteExpired(new Date(), manager);
  }

  private async verifyToken(token: string, expectedType: SessionType, device?: string): Promise<SessionJwtPayload> {
    const payload = await this.verifyJwt(token);
    const type = payload.type ?? 'access';
    const rawUserId =
      typeof payload.uid === 'number'
        ? payload.uid
        : typeof payload.userId === 'number'
          ? payload.userId
          : typeof payload.userId === 'string'
            ? Number(payload.userId)
            : typeof payload.sub === 'string'
              ? Number(payload.sub)
              : undefined;
    if (type !== expectedType) {
      throw oops('Token 無效', ReturnCode.ClientError, 401);
    }
    if (device && payload.device !== device) {
      throw oops('Token 無效', ReturnCode.ClientError, 401);
    }

    const uid = Number.isFinite(rawUserId) ? rawUserId : payload.uid;
    if (!uid) {
      throw oops('Token 無效', ReturnCode.ClientError, 401);
    }

    return { ...payload, type, uid: uid } as SessionJwtPayload;
  }

  private async createToken(
    user: UserModel,
    type: SessionType,
    device: string | undefined,
    manager?: EntityManager,
  ): Promise<string> {
    const userId = await this.encryptUserId(user);
    const payload: SessionJwtPayload = { userId, uid: user.id, device, type };
    const expiresIn =
      type === 'access'
        ? (this.configService.get<string>('JWT_EXPIRES_IN') ?? '1h')
        : (this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d');

    const token = await this.signJwt(payload, { subject: String(user.id), expiresIn });

    const exp = (await this.verifyJwt(token)).exp;
    if (!exp) {
      throw oops('Token 無效，沒有exp', ReturnCode.ServerError, 500);
    }

    await this.createSessionRepo.create(
      {
        sessionToken: token,
        userId: user.id,
        type,
        device,
        payload,
        expiresAt: dayjs.unix(exp).toDate(),
      },
      manager,
    );

    return token;
  }

  private async encryptUserId(user: UserModel): Promise<string> {
    if (!user.key) {
      throw oops('使用者資料異常', ReturnCode.ServerError, 500);
    }
    const security = ValueSecurity.create({ key: user.key });
    const encrypted = await security.encrypt(String(user.id));
    return encrypted.value;
  }

  private async signJwt(payload: SessionJwtPayload, options: JwtSignOptions = {}): Promise<string> {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');
    const jwt = new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt();

    if (options.subject) {
      jwt.setSubject(options.subject);
    }

    if (options.expiresIn) {
      jwt.setExpirationTime(options.expiresIn);
    }

    return jwt.sign(new TextEncoder().encode(secret));
  }

  private async verifyJwt(token: string): Promise<SessionJwtPayload> {
    const secret = this.configService.getOrThrow<string>('JWT_SECRET');
    const { payload } = await jwtVerify<SessionJwtPayload>(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
    });
    return payload as SessionJwtPayload;
  }
}
