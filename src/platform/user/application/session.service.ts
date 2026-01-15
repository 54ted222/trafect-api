import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { EntityManager } from 'typeorm';
import { SignJWT, jwtVerify, JWTPayload } from 'jose';

import { UserModel } from '../domain/user.model';
import { ValueSecurity } from '../domain/value-protection.value';
import { SessionModel, SessionType } from '../domain/session.model';
import { CreateSessionRepo } from '../infrastructure/create-session.repo';
import { FindSessionByTokenRepo } from '../infrastructure/find-session-by-token.repo';
import { RevokeSessionsRepo } from '../infrastructure/revoke-sessions.repo';
import { DeleteExpiredSessionsRepo } from '../infrastructure/delete-expired-sessions.repo';
import { FindUserByIdRepo } from '../infrastructure/find-user-by-id.repo';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';

type SessionRecordPayload = {
  userId: string;
  device?: string;
  type: SessionType;
};

type SessionJwtPayload = SessionRecordPayload & {
  exp?: number;
  iat?: number;
  sub?: string;
  uid?: number;
};

type CreateLoginTokensResult = {
  accessToken: string;
  refreshToken: string;
};

@Injectable()
export class SessionService {
  private readonly jwtToken: JwtToken;

  constructor(
    private readonly configService: ConfigService,
    private readonly createSessionRepo: CreateSessionRepo,
    private readonly findSessionByTokenRepo: FindSessionByTokenRepo,
    private readonly revokeSessionsRepo: RevokeSessionsRepo,
    private readonly deleteExpiredSessionsRepo: DeleteExpiredSessionsRepo,
    private readonly findUserByIdRepo: FindUserByIdRepo,
  ) {
    const secret = this.configService.get<string>('JWT_SECRET') ?? '';
    this.jwtToken = new JwtToken(secret);
  }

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

    const userId = this.resolveRawUserId(payload);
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

  async verifyRefreshToken(token: string): Promise<SessionJwtPayload> {
    return this.verifyToken(token, 'refresh');
  }

  async verifyAccessToken(token: string): Promise<SessionJwtPayload> {
    return this.verifyToken(token, 'access');
  }

  async ensureSessionExists(token: string, manager?: EntityManager): Promise<SessionModel> {
    const payload = await this.verifyToken(token, 'access');
    const existing = await this.findSessionByTokenRepo.findByToken(token, manager);
    if (existing) {
      if (existing.revokedAt || existing.expiresAt <= new Date() || existing.type !== 'access') {
        throw oops('未授權', ReturnCode.ClientError, 401);
      }
      const rawUserId = this.resolveRawUserId(payload);
      if (rawUserId && existing.userId !== rawUserId) {
        throw oops('Token 無效', ReturnCode.ClientError, 401);
      }
      return this.toModel(existing);
    }

    const userId = this.resolveRawUserId(payload);
    if (!userId) {
      throw oops('未授權', ReturnCode.ClientError, 401);
    }

    const expiresAt = payload.exp ? dayjs.unix(payload.exp).toDate() : this.resolveExpiresAt(this.getAccessExpiresIn());
    const created = await this.createSessionRepo.create(
      {
        sessionToken: token,
        userId,
        type: 'access',
        device: payload.device,
        payload,
        expiresAt,
      },
      manager,
    );
    return this.toModel(created);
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

  private async verifyToken(token: string, expectedType: SessionType): Promise<SessionJwtPayload> {
    const payload = (await this.jwtToken.verify(token)) as SessionJwtPayload;
    const type = payload.type ?? 'access';
    if (type !== expectedType) {
      throw oops('Token 無效', ReturnCode.ClientError, 401);
    }
    return { ...payload, type } as SessionJwtPayload;
  }

  private async createToken(
    user: UserModel,
    type: SessionType,
    device: string | undefined,

    manager?: EntityManager,
  ): Promise<string> {
    const encryptedUserId = await this.encryptUserId(user);
    const payload: SessionJwtPayload = {
      userId: encryptedUserId,
      uid: user.id,
      device,
      type,
    };
    const expiresIn =
      type === 'access'
        ? this.getAccessExpiresIn()
        : (this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d');

    const token = await this.jwtToken.sign(payload, { subject: String(user.id), expiresIn });
    const expiresAt = this.resolveExpiresAt(expiresIn);

    await this.createSessionRepo.create(
      {
        sessionToken: token,
        userId: user.id,
        type,
        device,
        payload,
        expiresAt,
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

  private resolveRawUserId(payload: SessionJwtPayload): number | null {
    if (typeof payload.uid === 'number' && Number.isFinite(payload.uid)) {
      return payload.uid;
    }
    if (typeof payload.userId === 'number' && Number.isFinite(payload.userId)) {
      return payload.userId;
    }
    if (typeof payload.userId === 'string') {
      const parsed = Number(payload.userId);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
    if (typeof payload.sub === 'string') {
      const parsed = Number(payload.sub);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
    return null;
  }

  private getAccessExpiresIn(): string {
    return this.configService.get<string>('JWT_EXPIRES_IN') ?? '1h';
  }

  private resolveExpiresAt(expiresIn: string): Date {
    const match = /^(\d+)([smhd])$/.exec(expiresIn);
    if (!match) {
      return dayjs().add(1, 'hour').toDate();
    }

    const amount = Number(match[1]);
    const unit = match[2];
    const unitMap: Record<string, dayjs.ManipulateType> = {
      s: 'second',
      m: 'minute',
      h: 'hour',
      d: 'day',
    };

    return dayjs().add(amount, unitMap[unit]).toDate();
  }

  private toModel(entity: {
    id: number;
    sessionToken: string;
    userId: number;
    type: SessionType;
    device?: string | null;
    payload: Record<string, unknown>;
    revokedAt?: Date | null;
    expiresAt: Date;
    updatedAt: Date;
    createdAt: Date;
  }): SessionModel {
    return {
      id: entity.id,
      sessionToken: entity.sessionToken,
      userId: entity.userId,
      type: entity.type,
      device: entity.device ?? undefined,
      payload: entity.payload,
      revokedAt: entity.revokedAt ?? undefined,
      expiresAt: entity.expiresAt,
      updatedAt: entity.updatedAt,
      createdAt: entity.createdAt,
    };
  }
}

interface JwtAuthPayload extends JWTPayload {
  sub?: string;
  userId?: number | string;
  email?: string;
}

type JwtSignOptions = {
  subject?: string;
  expiresIn?: string;
};

class JwtToken {
  constructor(private readonly secret: string) {}

  async sign(payload: JwtAuthPayload, options: JwtSignOptions = {}): Promise<string> {
    const secret = this.getSecret();
    const jwt = new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt();

    if (options.subject) {
      jwt.setSubject(options.subject);
    }

    if (options.expiresIn) {
      jwt.setExpirationTime(options.expiresIn);
    }

    return jwt.sign(new TextEncoder().encode(secret));
  }

  async verify(token: string): Promise<JwtAuthPayload> {
    const secret = this.getSecret();
    const { payload } = await jwtVerify<JwtAuthPayload>(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
    });
    return payload;
  }

  private getSecret(): string {
    if (!this.secret) {
      throw oops('JWT_SECRET 未設定', ReturnCode.ServerError, 500);
    }
    return this.secret;
  }
}
