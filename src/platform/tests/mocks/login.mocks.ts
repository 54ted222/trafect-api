import { LoginCommandDto } from '../../application/login.command';
import { DomainCommand } from '../../../common/application/domain-enum';
import { FindUserByEmailRepo } from '../../infrastructure/find-user-by-email.repo';
import { ConfigService } from '@nestjs/config';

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

export const makeLoginDeps = (overrides?: { findByEmail?: jest.Mock; config?: Record<string, string> }) => {
  const findByEmail = overrides?.findByEmail ?? jest.fn().mockResolvedValue(null);
  const config = overrides?.config ?? {};
  const get = jest.fn((key: string) => config[key]);

  return {
    findUserByEmailRepo: { findByEmail } as unknown as FindUserByEmailRepo,
    configService: { get } as unknown as ConfigService,
    spies: { findByEmail, get },
  };
};
