export type SessionType = 'access' | 'refresh';

export type SessionRecordPayload = {
  userId: string;
  uid?: number;
  device?: string;
  type: SessionType;
};
