import 'dotenv/config';
import { readFile, writeFile } from 'fs/promises';
import { resolve } from 'path';
import { ConfigService } from '@nestjs/config';

import dataSource from '../core/database/data-source';
import { JwtToken } from '../common/application/jwt-token';
import { UserEntity } from '../platform/user/infrastructure/entity/user.entity';

const main = async () => {
  const emailArg = process.argv[2];

  await dataSource.initialize();
  try {
    const user = emailArg ? await getUserByEmail(emailArg) : await getFakeUser();
    if (!user) {
      throw new Error(emailArg ? `User not found: ${emailArg}` : 'No fake user found');
    }

    const token = await signToken(user);
    await updateSwaggerAuthToken(token);
    console.log(
      JSON.stringify(
        {
          userId: user.id,
          email: user.email,
          token,
        },
        null,
        2,
      ),
    );
  } finally {
    await dataSource.destroy();
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

const getUserByEmail = async (email: string) => {
  const repo = dataSource.getRepository(UserEntity);
  return repo.findOne({ where: { email: email.toLowerCase() } });
};

const getFakeUser = async () => {
  const repo = dataSource.getRepository(UserEntity);
  return repo
    .createQueryBuilder('user')
    .where('user.email LIKE :email', { email: '%@faker.local' })
    .orderBy('user.createdAt', 'DESC')
    .getOne();
};

const signToken = async (user: UserEntity) => {
  const expiresIn = process.env.JWT_EXPIRES_IN ?? '1h';
  const configService = new ConfigService();
  const jwtToken = new JwtToken(configService);
  return jwtToken.sign(
    {
      email: user.email,
      userId: user.id,
    },
    { subject: String(user.id), expiresIn },
  );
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
