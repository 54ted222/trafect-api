import { faker } from '@faker-js/faker';
import { MigrationInterface, QueryRunner } from 'typeorm';
import { DomainEvent } from '../../common/application/domain-enum';
import { AuthProvider, UserStatus } from '../../platform/domain/user.model';
import { PlatformEventStoreEntity } from '../../platform/infrastructure/entity/platform-event-store.entity';
import { UserEntity } from '../../platform/infrastructure/entity/user.entity';
import { UserPassword } from '../../platform/domain/password.value';

export class FakerUser1768278176395 implements MigrationInterface {
  name = 'FakerUser1768278176395';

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
          provider: [AuthProvider.Password],
          password: password.value,
        },
        profile: {
          phone: faker.phone.number(),
          nickName: `${firstName} ${lastName}`,
          avatarUrl: faker.image.avatar(),
        },
        status: faker.helpers.arrayElement([UserStatus.Active, UserStatus.Active, UserStatus.Banned]),
      };
    });

    await queryRunner.manager.insert(UserEntity, users);

    const eventsCount = 24;
    const events = Array.from({ length: eventsCount }, () => {
      const eventId = faker.string.uuid();
      const requestId = `faker-${faker.string.uuid()}`;
      const name = faker.helpers.arrayElement(Object.values(DomainEvent));
      const timestamp = faker.date.recent({ days: 10 });
      return {
        id: eventId,
        requestId,
        eventName: name,
        eventTimestamp: timestamp,
        metadata: {
          requestId,
          timestamp: timestamp.toISOString(),
          type: 'event',
          name,
          eventId,
        },
        payload: {
          userId: faker.string.uuid(),
          note: faker.lorem.sentence(),
        },
      };
    });

    await queryRunner.manager.insert(PlatformEventStoreEntity, events);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // if (!this.shouldRun()) {
    //   return;
    // }
    await queryRunner.query(`DELETE FROM "platform_event_store" WHERE "request_id" LIKE 'faker-%'`);
    await queryRunner.query(`DELETE FROM "users" WHERE "email" LIKE '%@faker.local'`);
  }

  // private shouldRun(): boolean {
  //   console.log('NODE_ENV: ', process.env.NODE_ENV);
  //   console.log('MIGRATION_FAKE: ', process.env.MIGRATION_FAKE);

  //   const env = process.env.NODE_ENV ?? 'production';
  //   const allowFake = (process.env.MIGRATION_FAKE ?? '').toLowerCase() === 'true';
  //   return env !== 'production' && allowFake;
  // }
}
