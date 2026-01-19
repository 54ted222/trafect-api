import { LoginUserCommand } from '../../../auth/application/login.command';
import { ReturnCode } from '../../../../common/application/return-code';
import { Exception } from '../../../../common/application/exception';
import { makeLoginCommand, makeLoginDeps } from '../mocks/login.mocks';
import * as bcrypt from 'bcrypt';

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
      createLoginTokens: jest.fn().mockResolvedValue({
        accessToken: 'mock-access',
        refreshToken: 'mock-refresh',
      }),
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.appendPlatformEventStoreService,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.updateUserAuthRepo,
      deps.createLoginTokensService,
    );
    const result = await command.execute(makeLoginCommand());

    expect(result.metadata.code).toBe(ReturnCode.Success);
    expect(result.payload.userId).toBe(1);
    expect(result.payload.email).toBe('user@example.com');
    expect(result.payload.accessToken).toBe('mock-access');
    expect(result.payload.refreshToken).toBe('mock-refresh');
    expect(deps.spies.appendEventStore).toHaveBeenCalledTimes(1);
    expect(deps.spies.publishOne).toHaveBeenCalledTimes(1);
    expect(deps.spies.updateLogin).toHaveBeenCalledTimes(1);
    expect(deps.spies.createLoginTokens).toHaveBeenCalledTimes(1);
  });

  it('throws when email not found', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue(null),
    });

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.appendPlatformEventStoreService,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.updateUserAuthRepo,
      deps.createLoginTokensService,
    );
    await expect(command.execute(makeLoginCommand())).rejects.toMatchObject({
      code: ReturnCode.UserInvalidEmail,
    });
    expect(deps.spies.appendEventStore).not.toHaveBeenCalled();
  });

  it('throws when password is invalid', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue({
        id: 1,
        email: 'user@example.com',
        auth: { provider: { password: { password: 'hashed-password' } }, loginCount: 0, lastLoginAt: null },
        version: 1,
      }),
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.appendPlatformEventStoreService,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.updateUserAuthRepo,
      deps.createLoginTokensService,
    );
    await expect(command.execute(makeLoginCommand())).rejects.toMatchObject({
      code: ReturnCode.UserInvalidPassword,
    });
    expect(deps.spies.appendEventStore).not.toHaveBeenCalled();
  });

  it('wraps unexpected errors', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockRejectedValue(new Error('db down')),
    });

    const command = new LoginUserCommand(
      deps.findUserByEmailRepo,
      deps.appendPlatformEventStoreService,
      deps.unitOfWork,
      deps.eventPublisher,
      deps.updateUserAuthRepo,
      deps.createLoginTokensService,
    );
    const error = await command.execute(makeLoginCommand()).catch((err) => err);
    expect(error).toBeInstanceOf(Exception);
    expect(error).toMatchObject({ code: ReturnCode.ServerError });
    expect(deps.spies.appendEventStore).not.toHaveBeenCalled();
  });
});
