import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { SessionService } from '../application/session.service';
import { SessionModel } from '../domain/session.model';

@Injectable()
export class SessionFacade {
  constructor(private readonly sessionService: SessionService) {}

  verifyAccessToken(token: string) {
    return this.sessionService.verifyAccessToken(token);
  }

  ensureSessionExists(token: string, manager?: EntityManager): Promise<SessionModel> {
    return this.sessionService.ensureSessionExists(token, manager);
  }
}
