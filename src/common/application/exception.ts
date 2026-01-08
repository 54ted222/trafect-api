import { ReturnCode } from './return-code';

export class Exception extends Error {
  code: string;
  httpStatus?: number;
  debugData?: any;

  constructor(opt: { message: string; code: string; httpStatus?: number }) {
    super(opt.message);
    this.code = opt.code;
    this.httpStatus = opt.httpStatus ?? 500;
  }

  debug(data: object): this {
    this.debugData = data;
    return this;
  }
}

export const oops = (message: string, code: ReturnCode = ReturnCode.ServerError, httpStatus: number = 500) => {
  return new Exception({ message, code, httpStatus });
};
