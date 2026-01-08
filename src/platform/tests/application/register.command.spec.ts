import { RegisterUserCommand } from '../../application/register.command';
import { DomainEvent } from '../../../common/application/domain-enum';
import { ReturnCode } from '../../../common/application/return-code';
import { Exception } from '../../../common/application/exception';
import { makeRegisterCommand, makeRegisterDeps } from '../mocks/register.mocks';
import * as crypto from 'crypto';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
}));

beforeEach(() => {
  jest.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-0000-0000-000000000000');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('RegisterUserCommand', () => {
  it('creates user, stores event, and publishes event', async () => {
    const deps = makeRegisterDeps({
      createUser: jest.fn().mockResolvedValue({
        id: 'user-id',
        email: 'user@example.com',
      }),
      createEventStore: jest.fn().mockResolvedValue(undefined),
      publishOne: jest.fn().mockResolvedValue(undefined),
    });

    const command = new RegisterUserCommand(
      deps.findUserByEmailRepo,
      deps.createUserRepo,
      deps.createPlatformEventStoreRepo,
      deps.unitOfWork,
      deps.eventPublisher,
    );

    const result = await command.execute(makeRegisterCommand());

    expect(result.metadata.code).toBe(ReturnCode.Success);
    expect(result.payload).toEqual({ userId: 'user-id', email: 'user@example.com' });
    expect(deps.spies.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@example.com',
        password: 'hashed-password',
      }),
      deps.unitOfWork.session,
    );
    expect(deps.spies.createEventStore).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          name: DomainEvent.User_Registered,
          eventId: 'event-id',
          type: 'event',
        }),
        payload: {
          userId: 'user-id',
          email: 'user@example.com',
        },
      }),
      deps.unitOfWork.session,
    );
    expect(deps.spies.publishOne).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          name: DomainEvent.User_Registered,
          eventId: 'event-id',
        }),
      }),
    );
  });

  it('throws when email already exists', async () => {
    const deps = makeRegisterDeps({
      findByEmail: jest.fn().mockResolvedValue({ id: 'user-id', email: 'user@example.com' }),
    });

    const command = new RegisterUserCommand(
      deps.findUserByEmailRepo,
      deps.createUserRepo,
      deps.createPlatformEventStoreRepo,
      deps.unitOfWork,
      deps.eventPublisher,
    );

    await expect(command.execute(makeRegisterCommand())).rejects.toMatchObject({
      code: ReturnCode.UserEmailExists,
    });
    expect(deps.spies.createUser).not.toHaveBeenCalled();
    expect(deps.spies.createEventStore).not.toHaveBeenCalled();
    expect(deps.spies.publishOne).not.toHaveBeenCalled();
  });

  it('wraps unexpected errors', async () => {
    const deps = makeRegisterDeps({
      findByEmail: jest.fn().mockRejectedValue(new Error('db down')),
    });

    const command = new RegisterUserCommand(
      deps.findUserByEmailRepo,
      deps.createUserRepo,
      deps.createPlatformEventStoreRepo,
      deps.unitOfWork,
      deps.eventPublisher,
    );

    const error = await command.execute(makeRegisterCommand()).catch((err) => err);
    expect(error).toBeInstanceOf(Exception);
    expect(error).toMatchObject({ code: ReturnCode.ServerError });
  });
});
