import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BaseType } from './base-type';

@Injectable()
export class IEventPublisher {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  /**
   * 發布領域事件
   * @param events 領域事件陣列
   */
  async publish(events: BaseType[]): Promise<void> {
    if (!events || events.length === 0) {
      return;
    }

    for (const event of events) {
      // 使用事件名稱作為事件鍵值
      await this.eventEmitter.emitAsync(event.metadata.name, event);
    }
  }

  /**
   * 發布單一領域事件
   * @param event 領域事件
   */
  async publishOne(event: BaseType): Promise<void> {
    await this.eventEmitter.emitAsync(event.metadata.name, event);
  }
}
