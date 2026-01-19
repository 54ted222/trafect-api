import { RegisterUserCommand } from '../../../auth/application/register.command';
import { DomainEvent } from '../../../common/application/domain-enum';
import { ReturnCode } from '../../../common/application/return-code';
import { Exception } from '../../../common/application/exception';
import { makeRegisterCommand, makeRegisterDeps } from '../mocks/register.mocks';
import * as crypto from 'crypto';
import { UserStatus } from '../../domain/user.model';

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
        id: 1,
        email: 'user@example.com',
        auth: { provider: { password: { password: 'hashed-password' } }, loginCount: 0, lastLoginAt: null },
        isParntner: false,
        isMember: false,
        status: UserStatus.Active,
        version: 1,
        updatedAt: new Date('2024-01-01T00:00:00.000Z'),
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
      }),
      appendEventStore: jest.fn((event) => event),
      publishOne: jest.fn().mockResolvedValue(undefined),
    });

    const command = new RegisterUserCommand(
      deps.findUserByEmailRepo,
      deps.createUserRepo,
      deps.appendPlatformEventStoreService,
      deps.unitOfWork,
      deps.eventPublisher,
    );

    const result = await command.execute(makeRegisterCommand());

    expect(result.metadata.code).toBe(ReturnCode.Success);
    expect(result.payload).toEqual({ userId: 1, email: 'user@example.com' });
    expect(deps.spies.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@example.com',
        password: 'hashed-password',
      }),
      deps.unitOfWork.session,
    );
    expect(deps.spies.appendEventStore).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          name: DomainEvent.User_Registered,
          uuid: '00000000-0000-0000-0000-000000000000',
          type: 'event',
          streamType: 'User',
          streamId: '1',
          version: 1,
        }),
        payload: {
          userId: 1,
          email: 'user@example.com',
        },
      }),
      deps.unitOfWork.session,
    );
    expect(deps.spies.publishOne).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          name: DomainEvent.User_Registered,
          uuid: '00000000-0000-0000-0000-000000000000',
        }),
      }),
    );
  });

  it('throws when email already exists', async () => {
    const deps = makeRegisterDeps({
      findByEmail: jest.fn().mockResolvedValue({ id: 1, email: 'user@example.com' }),
    });

    const command = new RegisterUserCommand(
      deps.findUserByEmailRepo,
      deps.createUserRepo,
      deps.appendPlatformEventStoreService,
      deps.unitOfWork,
      deps.eventPublisher,
    );

    await expect(command.execute(makeRegisterCommand())).rejects.toMatchObject({
      code: ReturnCode.UserEmailExists,
    });
    expect(deps.spies.createUser).not.toHaveBeenCalled();
    expect(deps.spies.appendEventStore).not.toHaveBeenCalled();
    expect(deps.spies.publishOne).not.toHaveBeenCalled();
  });

  it('wraps unexpected errors', async () => {
    const deps = makeRegisterDeps({
      findByEmail: jest.fn().mockRejectedValue(new Error('db down')),
    });

    const command = new RegisterUserCommand(
      deps.findUserByEmailRepo,
      deps.createUserRepo,
      deps.appendPlatformEventStoreService,
      deps.unitOfWork,
      deps.eventPublisher,
    );

    const error = await command.execute(makeRegisterCommand()).catch((err) => err);
    expect(error).toBeInstanceOf(Exception);
    expect(error).toMatchObject({ code: ReturnCode.ServerError });
  });
});
