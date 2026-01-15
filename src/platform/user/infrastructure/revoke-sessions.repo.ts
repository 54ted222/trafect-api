import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { SessionEntity } from './entity/session.entity';
import { SessionType } from '../domain/session.model';

export type RevokeSessionsInput = {
  userId: number;
  revokedAt?: Date;
};

@Injectable()
export class RevokeSessionsRepo {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepo: Repository<SessionEntity>,
  ) {}

  async revoke(input: RevokeSessionsInput, manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(SessionEntity) : this.sessionRepo;
    const revokedAt = input.revokedAt ?? new Date();
    const builder = repo
      .createQueryBuilder()
      .update(SessionEntity)
      .set({ revokedAt })
      .where('userId = :userId', { userId: input.userId })
      .andWhere('revokedAt IS NULL');

    const result = await builder.execute();
    return result.affected ?? 0;
  }
}
