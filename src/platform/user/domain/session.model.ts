export type SessionType = 'access' | 'refresh';

export type SessionModel = {
  id: number;
  reflashToken: string;
  userId: number;
  payload: Record<string, unknown>;
  revokedAt?: Date | null;
  expiresAt: Date;
  updatedAt: Date;
  createdAt: Date;
};
