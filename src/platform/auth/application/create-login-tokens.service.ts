import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { JwtTokenService } from './jwt-token.service';
import { CreateTokenRepo } from '../infrastructure/create-token-model.repo';
import { RevokeTokenModelsRepo } from '../infrastructure/revoke-token-models.repo';

@Injectable()
export class CreateLoginTokensService {
  constructor(
    private readonly jwtTokenService: JwtTokenService,
    private readonly createTokenRepo: CreateTokenRepo,
    private readonly revokeTokenModelsRepo: RevokeTokenModelsRepo,
  ) {}

  async execute(userId: number, device: string, manager?: EntityManager) {
    await this.revokeTokenModelsRepo.revoke({ userId: userId, device }, manager);
    const refresh = await this.jwtTokenService.createToken(userId, 'refresh', device);
    const access = await this.jwtTokenService.createToken(userId, 'access', device);

    const session = await this.createTokenRepo.create(
      {
        refreshToken: refresh.token,
        device: device,
        userId: userId,
        payload: {},
        expiresAt: refresh.expiresAt,
      },
      manager,
    );

    return { accessToken: access.token, refreshToken: refresh.token, session };
  }
}
