import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { SessionEntity } from './entity/session.entity';

@Injectable()
export class DeleteExpiredSessionsRepo {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepo: Repository<SessionEntity>,
  ) {}

  async deleteExpired(now: Date = new Date(), manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(SessionEntity) : this.sessionRepo;
    const result = await repo
      .createQueryBuilder()
      .delete()
      .from(SessionEntity)
      .where('expiresAt <= :now', { now })
      .execute();

    return result.affected ?? 0;
  }
}
