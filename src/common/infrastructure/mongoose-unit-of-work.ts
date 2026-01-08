import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ClientSession } from 'mongoose';
import { IUnitOfWork } from '../../common/application/unit-of-work';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MongooseUnitOfWork extends IUnitOfWork {
  private readonly useTransactions: boolean;

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly eventEmitter: EventEmitter2,
    private readonly configService: ConfigService,
  ) {
    super();
    // 在開發環境中預設不使用 transaction，可透過環境變數 USE_TRANSACTIONS=true 啟用
    this.useTransactions = this.configService.get<string>('USE_TRANSACTIONS') === 'true';
  }

  async execute<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
    if (!this.useTransactions) {
      // 不使用 transaction，直接執行
      const session = await this.connection.startSession();
      try {
        const result = await work(session);
        return result;
      } finally {
        session.endSession();
      }
    }

    // 使用 transaction
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const t = await work(session);

      // 提交事務
      await session.commitTransaction();

      return t;
    } catch (error) {
      // 發生錯誤時回滾事務
      await session.abortTransaction();
      throw error;
    } finally {
      // 結束 session
      session.endSession();
    }
  }
}
