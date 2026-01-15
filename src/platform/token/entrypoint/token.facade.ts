import { Injectable } from '@nestjs/common';

import { TokenService } from '../application/token.service';

@Injectable()
export class TokenFacade {
  constructor(private readonly tokenService: TokenService) {}

  verifyAccessToken(token: string, device?: string): Promise<{ userId: number }> {
    return this.tokenService.verifyAccessToken(token, device);
  }
}
