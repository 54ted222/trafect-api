import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { TokenEntity } from './entity/token.entity';

export type RevokeTokensInput = {
  userId: number;
  device?: string;
  revokedAt?: Date;
};

@Injectable()
export class RevokeTokenModelsRepo {
  constructor(
    @InjectRepository(TokenEntity)
    private readonly sessionRepo: Repository<TokenEntity>,
  ) {}

  async revoke(input: RevokeTokensInput, manager?: EntityManager): Promise<number> {
    const repo = manager ? manager.getRepository(TokenEntity) : this.sessionRepo;
    const revokedAt = input.revokedAt ?? new Date();
    const builder = repo
      .createQueryBuilder()
      .update(TokenEntity)
      .set({ revokedAt })
      .where('userId = :userId', { userId: input.userId })
      .andWhere('revokedAt IS NULL');

    if (input.device) {
      builder.andWhere('device = :device', { device: input.device });
    }

    const result = await builder.execute();
    return result.affected ?? 0;
  }
}
