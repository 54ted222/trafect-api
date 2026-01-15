import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { TokenEntity } from './entity/token.entity';

@Injectable()
export class FindTokenModelByTokenRepo {
  constructor(
    @InjectRepository(TokenEntity)
    private readonly sessionRepo: Repository<TokenEntity>,
  ) {}

  async findByToken(sessionToken: string, manager?: EntityManager): Promise<TokenEntity | null> {
    const repo = manager ? manager.getRepository(TokenEntity) : this.sessionRepo;
    return repo.findOne({ where: { reflashToken: sessionToken } });
  }
}
