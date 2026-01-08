import { LoginUserCommand } from '../../application/login.command';
import { ReturnCode } from '../../../common/application/return-code';
import { Exception } from '../../../common/application/exception';
import { makeLoginCommand, makeLoginDeps } from '../mocks/login.mocks';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
}));

describe('LoginUserCommand', () => {
  it('logs in user with valid credentials', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue({
        id: 'user-id',
        email: 'user@example.com',
        auth: { password: 'hashed-password' },
      }),
      config: { JWT_SECRET: 'test-secret', JWT_EXPIRES_IN: '1h' },
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const command = new LoginUserCommand(deps.findUserByEmailRepo, deps.configService);
    const result = await command.execute(makeLoginCommand());

    expect(result.metadata.code).toBe(ReturnCode.Success);
    expect(result.payload.userId).toBe('user-id');
    expect(result.payload.email).toBe('user@example.com');
    expect(result.payload.token).toEqual(expect.any(String));
  });

  it('throws when email not found', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue(null),
      config: { JWT_SECRET: 'test-secret' },
    });

    const command = new LoginUserCommand(deps.findUserByEmailRepo, deps.configService);
    await expect(command.execute(makeLoginCommand())).rejects.toMatchObject({
      code: ReturnCode.UserInvalidEmail,
    });
  });

  it('throws when password is invalid', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockResolvedValue({
        id: 'user-id',
        email: 'user@example.com',
        auth: { password: 'hashed-password' },
      }),
      config: { JWT_SECRET: 'test-secret' },
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const command = new LoginUserCommand(deps.findUserByEmailRepo, deps.configService);
    await expect(command.execute(makeLoginCommand())).rejects.toMatchObject({
      code: ReturnCode.UserInvalidPassword,
    });
  });

  it('wraps unexpected errors', async () => {
    const deps = makeLoginDeps({
      findByEmail: jest.fn().mockRejectedValue(new Error('db down')),
      config: { JWT_SECRET: 'test-secret' },
    });

    const command = new LoginUserCommand(deps.findUserByEmailRepo, deps.configService);
    const error = await command.execute(makeLoginCommand()).catch((err) => err);
    expect(error).toBeInstanceOf(Exception);
    expect(error).toMatchObject({ code: ReturnCode.ServerError });
  });
});
