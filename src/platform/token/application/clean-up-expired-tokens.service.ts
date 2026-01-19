import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { DeleteExpiredTokenModelsRepo } from '../infrastructure/delete-expired-token-models.repo';

@Injectable()
export class CleanUpExpiredTokensService {
  constructor(private readonly deleteExpiredTokenModelsRepo: DeleteExpiredTokenModelsRepo) {}

  async execute(manager?: EntityManager): Promise<number> {
    return this.deleteExpiredTokenModelsRepo.deleteExpired(new Date(), manager);
  }
}
