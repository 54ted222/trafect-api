import { LoginUserCommand } from '../../application/login.command';
import { ReturnCode } from '../../../common/application/return-code';
import { Exception } from '../../../common/application/exception';
import { makeLoginCommand, makeLoginDeps } from '../mocks/login.mocks';
import * as bcrypt from 'bcrypt';

jest.mock('jose', () => ({
  SignJWT: jest.fn().mockImplementation(() => ({
    setProtectedHeader: jest.fn().mockReturnThis(),
    setSubject: jest.fn().mockReturnThis(),
    setIssuedAt: jest.fn().mockReturnThis(),
    setExpirationTime: jest.fn().mockReturnThis(),
    sign: jest.fn().mockResolvedValue('mock-token'),
  })),
}));

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
}));

describe('LoginUserCommand', () => {
  it('logs in user with valid credentials', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue({
        id: 1,
        email: 'user@example.com',
        auth: { provider: { password: { password: 'hashed-password' } }, loginCount: 0, lastLoginAt: null },
        version: 1,
      }),
      updateLogin: jest.fn().mockResolvedValue({
        id: 1,
        email: 'user@example.com',
        auth: { provider: { password: { password: 'hashed-password' } }, loginCount: 1, lastLoginAt: new Date() },
        version: 2,
      }),
      config: { JWT_SECRET: 'test-secret', JWT_EXPIRES_IN: '1h' },
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.configService,
      deps.createPlatformEventStoreRepo,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.jwtToken,
      deps.updateUserAuthRepo,
    );
    const result = await command.execute(makeLoginCommand());

    expect(result.metadata.code).toBe(ReturnCode.Success);
    expect(result.payload.userId).toBe(1);
    expect(result.payload.email).toBe('user@example.com');
    expect(result.payload.token).toEqual(expect.any(String));
    expect(deps.spies.createEventStore).toHaveBeenCalledTimes(1);
    expect(deps.spies.publishOne).toHaveBeenCalledTimes(1);
    expect(deps.spies.updateLogin).toHaveBeenCalledTimes(1);
  });

  it('throws when email not found', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue(null),
      config: { JWT_SECRET: 'test-secret' },
    });

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.configService,
      deps.createPlatformEventStoreRepo,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.jwtToken,
      deps.updateUserAuthRepo,
    );
    await expect(command.execute(makeLoginCommand())).rejects.toMatchObject({
      code: ReturnCode.UserInvalidEmail,
    });
    expect(deps.spies.createEventStore).not.toHaveBeenCalled();
  });

  it('throws when password is invalid', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue({
        id: 1,
        email: 'user@example.com',
        auth: { provider: { password: { password: 'hashed-password' } }, loginCount: 0, lastLoginAt: null },
        version: 1,
      }),
      config: { JWT_SECRET: 'test-secret' },
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.configService,
      deps.createPlatformEventStoreRepo,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.jwtToken,
      deps.updateUserAuthRepo,
    );
    await expect(command.execute(makeLoginCommand())).rejects.toMatchObject({
      code: ReturnCode.UserInvalidPassword,
    });
    expect(deps.spies.createEventStore).not.toHaveBeenCalled();
  });

  it('wraps unexpected errors', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockRejectedValue(new Error('db down')),
      config: { JWT_SECRET: 'test-secret' },
    });

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.configService,
      deps.createPlatformEventStoreRepo,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.jwtToken,
      deps.updateUserAuthRepo,
    );
    const error = await command.execute(makeLoginCommand()).catch((err) => err);
    expect(error).toBeInstanceOf(Exception);
    expect(error).toMatchObject({ code: ReturnCode.ServerError });
    expect(deps.spies.createEventStore).not.toHaveBeenCalled();
  });
});
