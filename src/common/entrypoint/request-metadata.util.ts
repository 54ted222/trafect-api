import { randomUUID } from 'crypto';
import dayjs from 'dayjs';

type RequestMetadataInput = {
  requestId?: string;
  occurredAt?: string | Date;
  correlationId?: string;
  causationId?: string;
};

type RequestMetadata = {
  requestId: string;
  occurredAt: Date;
  correlationId: string;
  causationId: string;
};

export const resolveRequestMetadata = (input: RequestMetadataInput): RequestMetadata => {
  const requestId = input.requestId ?? randomUUID();
  const occurredAt = input.occurredAt
    ? input.occurredAt instanceof Date
      ? input.occurredAt
      : dayjs(input.occurredAt).toDate()
    : new Date();
  const correlationId = input.correlationId ?? requestId;
  const causationId = input.causationId ?? requestId;

  return {
    requestId,
    occurredAt,
    correlationId,
    causationId,
  };
};
