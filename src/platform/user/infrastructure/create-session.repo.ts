import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { SessionEntity } from './entity/session.entity';

export type CreateSessionInput = {
  sessionToken: string;
  userId: number;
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
    const existing = await repo.findOne({ where: { userId: input.userId } });
    if (existing) {
      existing.reflashToken = input.sessionToken;
      existing.payload = input.payload;
      existing.expiresAt = input.expiresAt;
      existing.revokedAt = input.revokedAt ?? null;
      return repo.save(existing);
    }

    const entity = repo.create({
      reflashToken: input.sessionToken,
      userId: input.userId,
      payload: input.payload,
      expiresAt: input.expiresAt,
      revokedAt: input.revokedAt ?? null,
    });

    return repo.save(entity);
  }
}
