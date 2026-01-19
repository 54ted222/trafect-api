import { Injectable } from '@nestjs/common';

import { JwtTokenService } from './jwt-token.service';

@Injectable()
export class VerifyAccessTokenService {
  constructor(private readonly jwtTokenService: JwtTokenService) {}

  async execute(token: string, device?: string): Promise<{ userId: number }> {
    const info = await this.jwtTokenService.verifyToken(token, 'access', device);
    return { userId: info.userId };
  }
}
