import 'dotenv/config';
import { readFile, writeFile } from 'fs/promises';
import { resolve } from 'path';
import { randomUUID } from 'crypto';
import { NestFactory } from '@nestjs/core';
import dayjs from 'dayjs';

import { AppCoreModule } from '../core/app.core.module';
import { RegisterUserCommand, RegisterCommandDto } from '../platform/user/application/register.command';
import { LoginUserCommand, LoginCommandDto } from '../platform/user/application/login.command';
import { DomainCommand } from '../common/application/domain-enum';
import { ReturnCode } from '../common/application/return-code';

// cli
// yarn generate:token [email] [password] [device]

const main = async () => {
  const emailArg = process.argv[2];
  const passwordArg = process.argv[3];
  const deviceArg = process.argv[4];
  const email = emailArg ?? `faker+${Date.now()}@faker.local`;
  const password = passwordArg ?? 'password123';

  const app = await NestFactory.createApplicationContext(AppCoreModule, { logger: ['error', 'warn'] });

  try {
    const registerCommand = app.get(RegisterUserCommand);
    const loginCommand = app.get(LoginUserCommand);

    const registered = await registerUser(registerCommand, {
      email,
      password,
      phone: '09987654321',
      nickName: `FakerUser(${new Date().toLocaleString()})`,
    });

    const loginResult = await loginUser(loginCommand, {
      email: registered.email,
      password,
      device: deviceArg,
    });

    await updateSwaggerAuthToken(loginResult.accessToken);
    console.log(
      JSON.stringify(
        {
          userId: loginResult.userId,
          email: loginResult.email,
          refreshToken: loginResult.refreshToken,
          accessToken: loginResult.accessToken,
        },
        null,
        2,
      ),
    );
  } finally {
    await app.close();
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

const registerUser = async (
  command: RegisterUserCommand,
  payload: { email: string; password: string; phone: string; nickName?: string; avatarUrl?: string },
) => {
  const commandDto: RegisterCommandDto = {
    metadata: {
      requestId: randomUUID(),
      occurredAt: dayjs().toDate(),
      type: 'command',
      name: DomainCommand.User_Register,
    },
    payload,
  };

  try {
    const result = await command.execute(commandDto);
    return result.payload;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === ReturnCode.UserEmailExists) {
      return { userId: 0, email: payload.email };
    }
    throw error;
  }
};

const loginUser = async (command: LoginUserCommand, payload: { email: string; password: string; device?: string }) => {
  const commandDto: LoginCommandDto = {
    metadata: {
      requestId: randomUUID(),
      occurredAt: dayjs().toDate(),
      type: 'command',
      name: DomainCommand.User_Login,
    },
    payload,
  };

  const result = await command.execute(commandDto);
  return result.payload;
};

const updateSwaggerAuthToken = async (token: string) => {
  try {
    const envPath = resolve(process.cwd(), '.env');
    const content = await readFile(envPath, 'utf8');

    if (!content.includes('SWAGGER_AUTH_TOKEN=')) {
      return;
    }

    const nextContent = content.replace(/^SWAGGER_AUTH_TOKEN=.*$/m, `SWAGGER_AUTH_TOKEN=${token}`);
    await writeFile(envPath, nextContent, 'utf8');
  } catch (error) {
    console.log('Failed to update SWAGGER_AUTH_TOKEN in .env file:', error);
    return;
  }
};
