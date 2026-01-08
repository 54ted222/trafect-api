import * as bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';
import type { AnyBulkWriteOperation, Db } from 'mongodb';

type SeedUser = {
  email: string;
  auth: {
    provider: string[];
    password: string;
  };
  profile: {
    phone: string;
    nickName: string;
    avatarUrl: string;
  };
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

const SEED_EMAIL_PREFIX = 'seed_user_';
const DEFAULT_PASSWORD = 'P@ssw0rd!';
const DEFAULT_USER_COUNT = 10;

function shouldSeedFakeData(): boolean {
  return process.env.SEED_FAKE_DATA === 'true' || process.env.NODE_ENV === 'development';
}

function buildSeedUsers(passwordHash: string, count: number): SeedUser[] {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => ({
    email: `${SEED_EMAIL_PREFIX}${index + 1}@example.com`,
    auth: {
      provider: ['password'],
      password: passwordHash,
    },
    profile: {
      phone: faker.phone.number(),
      nickName: faker.person.firstName(),
      avatarUrl: faker.image.avatar(),
    },
    status: 'active',
    createdAt: now,
    updatedAt: now,
  }));
}

module.exports = {
  async up(db: Db) {
    if (!shouldSeedFakeData()) {
      return;
    }

    const rawCount = process.env.SEED_USER_COUNT ?? String(DEFAULT_USER_COUNT);
    const count = Number.parseInt(rawCount, 10);
    const seedCount = Number.isNaN(count) ? DEFAULT_USER_COUNT : count;
    const seedPassword = process.env.SEED_DEFAULT_PASSWORD ?? DEFAULT_PASSWORD;
    const passwordHash = await bcrypt.hash(seedPassword, 10);
    const users = buildSeedUsers(passwordHash, seedCount);

    const operations: AnyBulkWriteOperation<SeedUser>[] = users.map((user) => ({
      updateOne: {
        filter: { email: user.email },
        update: { $setOnInsert: user },
        upsert: true,
      },
    }));

    if (operations.length > 0) {
      await db.collection<SeedUser>('users').bulkWrite(operations, { ordered: false });
    }
  },

  async down(db: Db) {
    await db
      .collection<SeedUser>('users')
      .deleteMany({ email: new RegExp(`^${SEED_EMAIL_PREFIX}\\d+@example\\.com$`) });
  },
};
