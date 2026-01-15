import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SignJWT, jwtVerify, JWTPayload } from 'jose';
import { oops } from './exception';
import { ReturnCode } from './return-code';

export interface JwtAuthPayload extends JWTPayload {
  sub?: string;
  userId?: number | string;
  email?: string;
}

export type JwtSignOptions = {
  subject?: string;
  expiresIn?: string;
};

@Injectable()
export class JwtToken {
  constructor(private readonly configService: ConfigService) {}

  async sign(payload: JwtAuthPayload, options: JwtSignOptions = {}): Promise<string> {
    const secret = this.getSecret();
    const jwt = new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt();

    if (options.subject) {
      jwt.setSubject(options.subject);
    }

    if (options.expiresIn) {
      jwt.setExpirationTime(options.expiresIn);
    }

    return jwt.sign(new TextEncoder().encode(secret));
  }

  async verify(token: string): Promise<JwtAuthPayload> {
    const secret = this.getSecret();
    const { payload } = await jwtVerify<JwtAuthPayload>(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
    });
    return payload;
  }

  private getSecret(): string {
    const secret = this.configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw oops('JWT_SECRET 未設定', ReturnCode.ServerError, 500);
    }
    return secret;
  }
}
