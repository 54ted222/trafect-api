import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { SessionEntity } from './entity/session.entity';
import { SessionType } from '../domain/session.model';

export type CreateSessionInput = {
  sessionToken: string;
  userId: number;
  type: SessionType;
  device?: string;
  payload: Record<string, unknown>;
  expiresAt: Date;
  revokedAt?: Date | null;
};

@Injectable()
export class CreateSessionRepo {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepo: Repository<SessionEntity>,
  ) {}

  async create(input: CreateSessionInput, manager?: EntityManager): Promise<SessionEntity> {
    const repo = manager ? manager.getRepository(SessionEntity) : this.sessionRepo;
    const entity = repo.create({
      sessionToken: input.sessionToken,
      userId: input.userId,
      type: input.type,
      device: input.device ?? null,
      payload: input.payload,
      expiresAt: input.expiresAt,
      revokedAt: input.revokedAt ?? null,
    });

    return repo.save(entity);
  }
}
