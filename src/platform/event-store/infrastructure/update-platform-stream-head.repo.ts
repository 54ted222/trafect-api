import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { PlatformStreamHeadEntity } from './entity/platform-stream-head.entity';
import { oops } from '../../../common/application/exception';
import { ReturnCode } from '../../../common/application/return-code';

export type UpdatePlatformStreamHeadInput = {
  streamType: string;
  streamId: string;
};

@Injectable()
export class UpdatePlatformStreamHeadRepo {
  async getNextVersion(input: UpdatePlatformStreamHeadInput, manager: EntityManager): Promise<number> {
    const repo = manager.getRepository(PlatformStreamHeadEntity);
    let streamHead = await repo.findOne({
      where: { streamType: input.streamType, streamId: input.streamId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!streamHead) {
      streamHead = repo.create({
        streamType: input.streamType,
        streamId: input.streamId,
        currentVersion: 0,
      });
      await repo.save(streamHead);
      streamHead = await repo.findOne({
        where: { streamType: input.streamType, streamId: input.streamId },
        lock: { mode: 'pessimistic_write' },
      });
    }

    if (!streamHead) {
      throw oops('platform_stream_head not found after creation', ReturnCode.ServerError);
    }

    streamHead.currentVersion += 1;
    const saved = await repo.save(streamHead);
    return saved.currentVersion;
  }
}
