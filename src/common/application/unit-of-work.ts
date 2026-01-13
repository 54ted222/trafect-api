import type { EntityManager } from 'typeorm';

/**
 * Unit of Work 實現
 * 確保資料改動與事件發布在同一個事務中完成
 */
export abstract class IUnitOfWork {
  /**
   * 執行事務操作
   * @param work 要執行的業務邏輯（包含資料修改和事件收集）
   * @returns 事務執行結果
   */
  abstract execute<T>(work: (manager: EntityManager) => Promise<T>): Promise<T>;
}
