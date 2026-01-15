import { ReturnCode } from './return-code';

export class Exception extends Error {
  code: string;
  httpStatus?: number;
  debug?: any;
  payload?: any;

  constructor(opt: { message: string; code: string; httpStatus?: number }) {
    super(opt.message);
    this.code = opt.code;
    this.httpStatus = opt.httpStatus ?? 500;
  }

  withDebug(data: object): this {
    this.debug = data;
    return this;
  }

  withCause(err: any): this {
    (this as any).cause = err;
    return this;
  }

  withPayload(payload: any): this {
    this.payload = payload;
    return this;
  }
}

export const oops = (message: string, code: ReturnCode = ReturnCode.ServerError, httpStatus: number = 500) => {
  return new Exception({ message, code, httpStatus });
};

export const toException = (err: any): Exception => {
  if (err instanceof Exception) {
    return err;
  }
  return oops(err?.message ?? 'Unknown Error').withCause(err);
};

export const isException = (err: any): err is Exception => {
  return err instanceof Exception;
};
