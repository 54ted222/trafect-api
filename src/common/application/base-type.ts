import { ReturnCode } from './return-code';
import { DomainCommand, DomainEvent, DomainQuery, StreamType } from './domain-enum';

export abstract class IBaseUseCase {
  abstract execute(command: BaseType): Promise<BaseType>;
}

export class BaseType {
  metadata: IBaseMetadata & Record<string, any>;
  payload: any;
  debug?: any;
}

export type IBaseMetadata = {
  occurredAt: Date;
  requestId: string;
  correlationId?: string; // 用於關聯同一業務流程中的多個步驟
  causationId?: string; // 用於標識導致當前事件的前一個事件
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
      streamType: StreamType;
      streamId: string;
      version: number;
      causationId?: string;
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
