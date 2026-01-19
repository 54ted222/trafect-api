import { Injectable } from '@nestjs/common';

import { VerifyAccessTokenService } from '../application/verify-access-token.service';

@Injectable()
export class TokenFacade {
  constructor(private readonly verifyAccessTokenService: VerifyAccessTokenService) {}

  verifyAccessToken(token: string, device?: string): Promise<{ userId: number }> {
    return this.verifyAccessTokenService.execute(token, device);
  }
}
