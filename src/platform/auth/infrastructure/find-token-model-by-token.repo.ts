import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { TokenEntity } from './entity/token.entity';

@Injectable()
export class FindTokenModelByTokenRepo {
  constructor(
    @InjectRepository(TokenEntity)
    private readonly tokenRepo: Repository<TokenEntity>,
  ) {}

  async findByToken(reflashToken: string, manager?: EntityManager): Promise<TokenEntity | null> {
    const repo = manager ? manager.getRepository(TokenEntity) : this.tokenRepo;
    return repo.findOne({ where: { reflashToken: reflashToken } });
  }
}
