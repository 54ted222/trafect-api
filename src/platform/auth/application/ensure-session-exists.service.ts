import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { TokenModel } from '../domain/token.model';
import { FindTokenModelByUserIdRepo } from '../infrastructure/find-token-model-by-user-id.repo';

@Injectable()
export class EnsureSessionExistsService {
  constructor(private readonly findTokenModelByUserIdRepo: FindTokenModelByUserIdRepo) {}

  async execute(userId: number, device?: string, manager?: EntityManager): Promise<TokenModel> {
    const existing = await this.findTokenModelByUserIdRepo.findByUserId(userId, device, manager);

    // 如果 session 已存在，要多做幾項檢查，確保 session 有效且屬於同一使用者
    if (!existing) {
      throw oops('沒有Session', ReturnCode.UserInvalidCredentials, 401);
    }
    if (existing.revokedAt || existing.expiresAt <= new Date()) {
      throw oops('Session過期', ReturnCode.UserInvalidCredentials, 401);
    }
    return existing.toModel();
  }
}
