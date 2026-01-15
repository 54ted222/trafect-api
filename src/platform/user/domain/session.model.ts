export type SessionType = 'access' | 'refresh';

export type SessionModel = {
  id: number;
  sessionToken: string;
  userId: number;
  type: SessionType;
  device?: string | null;
  payload: Record<string, unknown>;
  revokedAt?: Date | null;
  expiresAt: Date;
  updatedAt: Date;
  createdAt: Date;
};
