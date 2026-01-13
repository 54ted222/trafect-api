import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager } from 'typeorm';
import { IUnitOfWork } from '../../common/application/unit-of-work';

@Injectable()
export class TypeOrmUnitOfWork extends IUnitOfWork {
  private readonly useTransactions: boolean;

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {
    super();
    // 在開發環境中預設不使用 transaction，可透過環境變數 USE_TRANSACTIONS=true 啟用
    this.useTransactions = this.configService.get<string>('USE_TRANSACTIONS') === 'true';
  }

  async execute<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    if (!this.useTransactions) {
      try {
        return await work(queryRunner.manager);
      } finally {
        await queryRunner.release();
      }
    }

    await queryRunner.startTransaction();

    try {
      const result = await work(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
