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
  timestamp: string;
} & IBaseMetadataType;

type IBaseMetadataType =
  | { type: 'request' }
  | { type: 'event'; name: DomainEvent; eventId: string }
  | { type: 'command'; name: DomainCommand }
  | { type: 'query'; name: DomainQuery }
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
