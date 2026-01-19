import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';
import { JwtTokenService } from './jwt-token.service';
import { FindTokenModelByUserIdRepo } from '../infrastructure/find-token-model-by-user-id.repo';

@Injectable()
export class CreateAccessTokenService {
  constructor(
    private readonly jwtTokenService: JwtTokenService,
    private readonly findTokenModelByUserIdRepo: FindTokenModelByUserIdRepo,
  ) {}

  async execute(refreshToken: string, device?: string, manager?: EntityManager): Promise<string> {
    const payload = await this.jwtTokenService.verifyToken(refreshToken, 'refresh', device);
    const sessionDevice = device ?? payload.device;
    const session = await this.findTokenModelByUserIdRepo.findByUserId(payload.userId, sessionDevice, manager);

    if (!session || session.reflashToken !== refreshToken) {
      throw oops('Session 無效', ReturnCode.UserInvalidCredentials, 401);
    }

    if (session.device !== sessionDevice) {
      throw oops('Session 裝置不符', ReturnCode.UserInvalidCredentials, 401);
    }

    if (session.revokedAt || session.expiresAt <= new Date()) {
      throw oops('Session 已過期', ReturnCode.UserInvalidCredentials, 401);
    }

    const access = await this.jwtTokenService.createToken(payload.userId, 'access', sessionDevice);
    return access.token;
  }
}
