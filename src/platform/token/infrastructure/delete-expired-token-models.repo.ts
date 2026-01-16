import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { TokenEntity } from './entity/token.entity';

@Injectable()
export class DeleteExpiredTokenModelsRepo {
  constructor(
    @InjectRepository(TokenEntity)
    private readonly sessionRepo: Repository<TokenEntity>,
  ) {}

  async deleteExpired(now: Date = new Date(), manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(TokenEntity) : this.sessionRepo;
    const result = await repo
      .createQueryBuilder()
      .delete()
      .from(TokenEntity)
      .where('expires_at <= :now', { now })
      .execute();

    return result.affected ?? 0;
  }
}
