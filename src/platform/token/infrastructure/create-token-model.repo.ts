import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { TokenEntity } from './entity/token.entity';

type CreateTokenInput = {
  sessionToken: string;
  device: string;
  userId: number;
  payload: Record<string, unknown>;
  expiresAt: Date;
  revokedAt?: Date | null;
};

@Injectable()
export class CreateTokenRepo {
  constructor(
    @InjectRepository(TokenEntity)
    private readonly tokenRepo: Repository<TokenEntity>,
  ) {}

  async create(input: CreateTokenInput, manager?: EntityManager): Promise<TokenEntity> {
    const repo = manager ? manager.getRepository(TokenEntity) : this.tokenRepo;
    const existing = await repo.findOne({ where: { userId: input.userId } });
    if (existing) {
      existing.reflashToken = input.sessionToken;
      existing.device = input.device;
      existing.payload = input.payload;
      existing.expiresAt = input.expiresAt;
      existing.revokedAt = input.revokedAt ?? null;
      return repo.save(existing);
    }

    const entity = repo.create({
      reflashToken: input.sessionToken,
      device: input.device,
      userId: input.userId,
      payload: input.payload,
      expiresAt: input.expiresAt,
      revokedAt: input.revokedAt ?? null,
    });

    return repo.save(entity);
  }
}
