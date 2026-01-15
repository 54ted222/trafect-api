import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { SessionEntity } from './entity/session.entity';

@Injectable()
export class FindSessionByUserIdRepo {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepo: Repository<SessionEntity>,
  ) {}

  async findByUserId(userId: number, manager?: EntityManager): Promise<SessionEntity | null> {
    const repo = manager ? manager.getRepository(SessionEntity) : this.sessionRepo;
    return repo.findOne({ where: { userId } });
  }
}
