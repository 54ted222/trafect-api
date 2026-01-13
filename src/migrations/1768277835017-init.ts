import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1768277835017 implements MigrationInterface {
  name = 'Init1768277835017';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "auth" jsonb NOT NULL, "profile" jsonb, "status" "public"."users_status_enum" NOT NULL DEFAULT 'active', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "idx_User_status" ON "users" ("status") `);
    await queryRunner.query(`CREATE UNIQUE INDEX "uk_User_email" ON "users" ("email") `);
    await queryRunner.query(
      `CREATE TABLE "platform_event_store" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "request_id" character varying NOT NULL, "event_name" "public"."platform_event_store_event_name_enum" NOT NULL, "event_timestamp" TIMESTAMP WITH TIME ZONE NOT NULL, "metadata" jsonb NOT NULL, "payload" jsonb NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e6b1d701009533c828fc141e562" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_PlatformEventStore_createdAt" ON "platform_event_store" ("created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_PlatformEventStore_eventTimestamp" ON "platform_event_store" ("event_timestamp") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_PlatformEventStore_eventName" ON "platform_event_store" ("event_name") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_PlatformEventStore_eventName"`);
    await queryRunner.query(`DROP INDEX "public"."idx_PlatformEventStore_eventTimestamp"`);
    await queryRunner.query(`DROP INDEX "public"."idx_PlatformEventStore_createdAt"`);
    await queryRunner.query(`DROP TABLE "platform_event_store"`);
    await queryRunner.query(`DROP INDEX "public"."uk_User_email"`);
    await queryRunner.query(`DROP INDEX "public"."idx_User_status"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
