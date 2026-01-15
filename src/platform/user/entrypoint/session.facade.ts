import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { UserModel } from '../domain/user.model';
import { SessionService, CreateLoginTokensResult, SessionJwtPayload } from '../application/session.service';
import { SessionType } from '../domain/session.model';

@Injectable()
export class SessionFacade {
  constructor(private readonly sessionService: SessionService) {}

  createLoginTokens(user: UserModel, device?: string, manager?: EntityManager): Promise<CreateLoginTokensResult> {
    return this.sessionService.createLoginTokens(user, device, manager);
  }

  createAccessToken(refreshToken: string, manager?: EntityManager): Promise<string> {
    return this.sessionService.createAccessToken(refreshToken, manager);
  }

  verifyAccessToken(token: string): Promise<SessionJwtPayload> {
    return this.sessionService.verifyAccessToken(token);
  }

  verifyRefreshToken(token: string): Promise<SessionJwtPayload> {
    return this.sessionService.verifyRefreshToken(token);
  }

  ensureSessionExists(token: string, manager?: EntityManager) {
    return this.sessionService.ensureSessionExists(token, manager);
  }

  revokeAllSessions(
    input: { userId: number; type?: SessionType; device?: string },
    manager?: EntityManager,
  ): Promise<number> {
    return this.sessionService.revokeAllSessions(input, manager);
  }

  cleanUpExpiredTokens(manager?: EntityManager): Promise<number> {
    return this.sessionService.cleanUpExpiredTokens(manager);
  }
}
