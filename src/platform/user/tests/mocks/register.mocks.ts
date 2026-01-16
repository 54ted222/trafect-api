import { EntityManager } from 'typeorm';

import { RegisterCommandDto } from '../../application/register.command';

import { FindUserByEmailRepo } from '../../infrastructure/find-user-by-email.repo';
import { CreateUserRepo } from '../../infrastructure/create-user.repo';
import { CreatePlatformEventStoreRepo } from '../../../event-store/infrastructure/create-platform-event-store.repo';

import { UnitOfWork } from '../../../../common/application/unit-of-work';
import { DomainCommand } from '../../../../common/application/domain-enum';
import { IEventPublisher } from '../../../../common/application/event-publisher';

export const makeRegisterCommand = (overrides?: Partial<RegisterCommandDto>): RegisterCommandDto => ({
  metadata: {
    requestId: 'request-id',
    occurredAt: new Date('2024-01-01T00:00:00.000Z'),
    correlationId: 'correlation-id',
    causationId: 'causation-id',
    type: 'command',
    name: DomainCommand.User_Register,
  },
  payload: {
    email: 'user@example.com',
    password: 'password123',
    phone: '123456789',
    nickName: 'nick',
    avatarUrl: 'https://example.com/avatar.png',
  },
  ...overrides,
});

// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
export const makeUnitOfWork = (): UnitOfWork & { session: EntityManager } => {
  const session = {} as EntityManager;
  return {
    session,
    execute: jest.fn(async (work: (session: EntityManager) => Promise<any>) => work(session)),
  };
};

export const makeRegisterDeps = (overrides?: {
  findByEmail?: jest.Mock;
  createUser?: jest.Mock;
  createEventStore?: jest.Mock;
  publishOne?: jest.Mock;
}) => {
  const findByEmail = overrides?.findByEmail ?? jest.fn().mockResolvedValue(null);
  const createUser = overrides?.createUser ?? jest.fn();
  const createEventStore = overrides?.createEventStore ?? jest.fn();
  const publishOne = overrides?.publishOne ?? jest.fn();
  const unitOfWork = makeUnitOfWork();

  return {
    findUserByEmailRepo: { findByEmail } as unknown as FindUserByEmailRepo,
    createUserRepo: { create: createUser } as unknown as CreateUserRepo,
    createPlatformEventStoreRepo: { create: createEventStore } as unknown as CreatePlatformEventStoreRepo,
    eventPublisher: { publishOne } as unknown as IEventPublisher,
    unitOfWork,
    spies: { findByEmail, createUser, createEventStore, publishOne },
  };
};
