import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { SessionEntity } from './entity/session.entity';

@Injectable()
export class FindSessionByTokenRepo {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepo: Repository<SessionEntity>,
  ) {}

  async findByToken(sessionToken: string, manager?: EntityManager): Promise<SessionEntity | null> {
    const repo = manager ? manager.getRepository(SessionEntity) : this.sessionRepo;
    return repo.findOne({ where: { reflashToken: sessionToken } });
  }
}
