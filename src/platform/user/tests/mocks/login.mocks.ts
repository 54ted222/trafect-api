import { LoginCommandDto } from '../../application/login.command';
import { FindUserByEmailRepo } from '../../infrastructure/find-user-by-email.repo';
import { CreatePlatformEventStoreRepo } from '../../../event-store/infrastructure/create-platform-event-store.repo';
import { EntityManager } from 'typeorm';
import { UpdateUserAuthRepo } from '../../infrastructure/update-user-auth.repo';
import { TokenService } from '../../../token/application/token.service';
import { DomainCommand } from '../../../../common/application/domain-enum';
import { UnitOfWork } from '../../../../common/application/unit-of-work';
import { IEventPublisher } from '../../../../common/application/event-publisher';

export const makeLoginCommand = (overrides?: Partial<LoginCommandDto>): LoginCommandDto => ({
  metadata: {
    requestId: 'request-id',
    occurredAt: new Date('2024-01-01T00:00:00.000Z'),
    correlationId: 'correlation-id',
    causationId: 'causation-id',
    type: 'command',
    name: DomainCommand.User_Login,
  },
  payload: {
    email: 'user@example.com',
    password: 'password123',
  },
  ...overrides,
});

export const makeUnitOfWork = (): UnitOfWork & { session: EntityManager } => {
  const session = {} as EntityManager;
  return {
    session,
    execute: jest.fn(async (work: (session: EntityManager) => Promise<any>) => work(session)),
  };
};

export const makeLoginDeps = (overrides?: {
  findByEmail?: jest.Mock;
  createEventStore?: jest.Mock;
  publishOne?: jest.Mock;
  updateLogin?: jest.Mock;
  createLoginTokens?: jest.Mock;
}) => {
  const findByEmail = overrides?.findByEmail ?? jest.fn().mockResolvedValue(null);
  const createEventStore = overrides?.createEventStore ?? jest.fn();
  const publishOne = overrides?.publishOne ?? jest.fn();
  const updateLogin = overrides?.updateLogin ?? jest.fn();
  const createLoginTokens =
    overrides?.createLoginTokens ??
    jest.fn().mockResolvedValue({ accessToken: 'mock-access', refreshToken: 'mock-refresh' });
  const unitOfWork = makeUnitOfWork();

  return {
    findUserByEmailRepo: { findByEmail } as unknown as FindUserByEmailRepo,
    createPlatformEventStoreRepo: { create: createEventStore } as unknown as CreatePlatformEventStoreRepo,
    eventPublisher: { publishOne } as unknown as IEventPublisher,
    updateUserAuthRepo: { updateLogin } as unknown as UpdateUserAuthRepo,
    tokenService: { createLoginTokens } as unknown as TokenService,
    unitOfWork,
    spies: { findByEmail, createEventStore, publishOne, updateLogin, createLoginTokens },
  };
};
