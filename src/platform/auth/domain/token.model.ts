export type TokenType = 'access' | 'refresh';

export type TokenModel = {
  id: number;
  reflashToken: string;
  device: string;
  userId: number;
  payload: Record<string, unknown>;
  revokedAt?: Date | null;
  expiresAt: Date;
  updatedAt: Date;
  createdAt: Date;
};
