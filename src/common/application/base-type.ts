import { ReturnCode } from './return-code';
import { DomainCommand, DomainEvent, DomainQuery } from './domain-enum';

export abstract class IBaseUseCase {
  abstract execute(command: BaseType): Promise<BaseType>;
}

export class BaseType {
  metadata: IBaseMetadata & Record<string, any>;
  payload: any;
}

export type IBaseMetadata = {
  requestId: string;
  occurredAt: Date;
} & IBaseMetadataType;

type IBaseMetadataType =
  | { type: 'request' }
  | { type: 'command'; name: DomainCommand }
  | { type: 'query'; name: DomainQuery }
  | {
      type: 'event';
      name: DomainEvent;
      uuid: string;
      idempotencyKey?: string;
      streamType: string;
      streamId: string;
      version: number;
      correlationId?: string;
      causationId?: string;
      occurredAt: Date;
    }
  | {
      type: 'result';
      executionTimeMs: number;
      code: ReturnCode; // Return Code
      message?: string;
      systemMessage?: string; // debug use only
    };

export type ISearchable<TFilter = object> = {
  pagination?: {
    page?: number;
    size?: number;
  };
  filter?: Record<string, any> & TFilter;
  sort?: Array<{ field: string; order: 'asc' | 'desc' }>;
};

export type IListable<TItem = any> = ISearchable & {
  items: TItem[];
  pagination?: {
    total: number;
  };
};
