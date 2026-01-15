import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { SessionService } from '../application/session.service';
import { SessionModel } from '../domain/session.model';

@Injectable()
export class SessionFacade {
  constructor(private readonly sessionService: SessionService) {}

  verifyAccessToken(token: string, device?: string): Promise<{ userId: number }> {
    return this.sessionService.verifyAccessToken(token, device);
  }

  ensureSessionExists(userId: string, manager?: EntityManager): Promise<SessionModel> {
    return this.sessionService.ensureSessionExists(userId, manager);
  }
}
