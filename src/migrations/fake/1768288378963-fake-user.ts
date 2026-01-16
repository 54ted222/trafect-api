import { faker } from '@faker-js/faker';
import { MigrationInterface, QueryRunner } from 'typeorm';
import { DomainEvent } from '../../common/application/domain-enum';

import { ValueSecurity } from '../../platform/user/domain/value-protection.value';
import { PlatformEventStoreEntity } from '../../platform/event-store/infrastructure/entity/platform-event-store.entity';
import { UserEntity } from '../../platform/user/infrastructure/entity/user.entity';
import { UserPassword } from '../../platform/user/domain/password.value';
import { UserStatus } from '../../platform/user/domain/user.model';

export class FakeUser1768288378963 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // if (!this.shouldRun()) {
    //   return;
    // }
    faker.seed(1768278176);
    const password = await UserPassword.hash('123456');

    const usersCount = 12;
    const users = Array.from({ length: usersCount }, () => {
      const firstName = faker.person.firstName();
      const lastName = faker.person.lastName();
      const email = `faker.${faker.string.alphanumeric({ length: 8 }).toLocaleLowerCase()}@faker.local`;
      return {
        email,
        auth: {
          provider: {
            password: {
              password: password.value,
            },
          },
          loginCount: 0,
          lastLoginAt: null,
        },
        nickName: `${firstName} ${lastName}`,
        avatarUrl: faker.image.avatar(),
        profile: {
          phone: faker.phone.number(),
        },
        isParntner: faker.datatype.boolean(),
        isMember: faker.datatype.boolean(),
        key: ValueSecurity.generateKey(),
        status: faker.helpers.arrayElement([UserStatus.Active, UserStatus.Active, UserStatus.Banned]),
      };
    });

    await queryRunner.manager.insert(UserEntity, users);

    const eventsCount = 24;
    const events = Array.from({ length: eventsCount }, () => {
      const requestId = `faker-${faker.string.uuid()}`;
      const uuid = faker.string.uuid();
      const name = faker.helpers.arrayElement(Object.values(DomainEvent));
      const timestamp = faker.date.recent({ days: 10 });
      return {
        uuid,
        name,
        streamType: 'User',
        streamId: String(faker.number.int({ min: 1, max: 10000 })),
        version: faker.number.int({ min: 1, max: 10 }),
        correlationId: faker.helpers.arrayElement([faker.string.uuid(), null]),
        causationId: faker.helpers.arrayElement([faker.string.uuid(), null]),
        metadata: {
          requestId,
          createdAt: timestamp.toISOString(),
          type: 'event',
        },
        payload: {
          userId: faker.number.int({ min: 1, max: 10000 }),
          note: faker.lorem.sentence(),
        },
        createdAt: timestamp,
      };
    });

    await queryRunner.manager.insert(PlatformEventStoreEntity, events);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // if (!this.shouldRun()) {
    //   return;
    // }
    await queryRunner.query(`DELETE FROM "platform_event_store" WHERE metadata->>'requestId' LIKE 'faker-%'`);
    await queryRunner.query(`DELETE FROM "user" WHERE "email" LIKE '%@faker.local'`);
  }

  // private shouldRun(): boolean {
  //   console.log('NODE_ENV: ', process.env.NODE_ENV);
  //   console.log('MIGRATION_FAKE: ', process.env.MIGRATION_FAKE);

  //   const env = process.env.NODE_ENV ?? 'production';
  //   const allowFake = (process.env.MIGRATION_FAKE ?? '').toLowerCase() === 'true';
  //   return env !== 'production' && allowFake;
  // }
}
