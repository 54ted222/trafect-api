import { LoginCommandDto } from '../../application/login.command';
import { DomainCommand } from '../../../common/application/domain-enum';
import { FindUserByEmailRepo } from '../../infrastructure/find-user-by-email.repo';
import { ConfigService } from '@nestjs/config';
import { CreatePlatformEventStoreRepo } from '../../infrastructure/create-platform-event-store.repo';
import { IEventPublisher } from '../../../common/application/event-publisher';
import { IUnitOfWork } from '../../../common/application/unit-of-work';
import { ClientSession } from 'mongoose';

export const makeLoginCommand = (overrides?: Partial<LoginCommandDto>): LoginCommandDto => ({
  metadata: {
    requestId: 'request-id',
    timestamp: new Date('2024-01-01T00:00:00.000Z').toISOString(),
    type: 'command',
    name: DomainCommand.User_Login,
  },
  payload: {
    email: 'user@example.com',
    password: 'password123',
  },
  ...overrides,
});

export const makeUnitOfWork = (): IUnitOfWork & { session: ClientSession } => {
  const session = {} as ClientSession;
  return {
    session,
    execute: jest.fn(async (work: (session: ClientSession) => Promise<any>) => work(session)),
  };
};

export const makeLoginDeps = (overrides?: {
  findByEmail?: jest.Mock;
  createEventStore?: jest.Mock;
  publishOne?: jest.Mock;
  config?: Record<string, string>;
}) => {
  const findByEmail = overrides?.findByEmail ?? jest.fn().mockResolvedValue(null);
  const createEventStore = overrides?.createEventStore ?? jest.fn();
  const publishOne = overrides?.publishOne ?? jest.fn();
  const config = overrides?.config ?? {};
  const get = jest.fn((key: string) => config[key]);
  const unitOfWork = makeUnitOfWork();

  return {
    findUserByEmailRepo: { findByEmail } as unknown as FindUserByEmailRepo,
    configService: { get } as unknown as ConfigService,
    createPlatformEventStoreRepo: { create: createEventStore } as unknown as CreatePlatformEventStoreRepo,
    eventPublisher: { publishOne } as unknown as IEventPublisher,
    unitOfWork,
    spies: { findByEmail, createEventStore, publishOne, get },
  };
};
