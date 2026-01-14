import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMerchantTables1769000000002 implements MigrationInterface {
  name = 'AddMerchantTables1769000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "merchants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_id" uuid NOT NULL, "name" character varying NOT NULL, "description" text, "info" jsonb NOT NULL, "status" character varying NOT NULL DEFAULT 'active', "version" integer NOT NULL DEFAULT 1, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "pk_Merchant_id" PRIMARY KEY ("id"), CONSTRAINT "fk_Merchant_ownerId" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(`CREATE INDEX "idx_Merchant_status" ON "merchants" ("status") `);
    await queryRunner.query(`CREATE INDEX "idx_Merchant_ownerId" ON "merchants" ("owner_id") `);

    await queryRunner.query(
      `CREATE TABLE "merchant_partners" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "merchant_id" uuid NOT NULL, "user_id" uuid NOT NULL, "roles" jsonb NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "pk_MerchantPartner_id" PRIMARY KEY ("id"), CONSTRAINT "fk_MerchantPartner_merchantId" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "fk_MerchantPartner_userId" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uk_MerchantPartner_merchantId_userId" ON "merchant_partners" ("merchant_id", "user_id") `,
    );
    await queryRunner.query(`CREATE INDEX "idx_MerchantPartner_merchantId" ON "merchant_partners" ("merchant_id") `);
    await queryRunner.query(`CREATE INDEX "idx_MerchantPartner_userId" ON "merchant_partners" ("user_id") `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_MerchantPartner_userId"`);
    await queryRunner.query(`DROP INDEX "public"."idx_MerchantPartner_merchantId"`);
    await queryRunner.query(`DROP INDEX "public"."uk_MerchantPartner_merchantId_userId"`);
    await queryRunner.query(`DROP TABLE "merchant_partners"`);
    await queryRunner.query(`DROP INDEX "public"."idx_Merchant_ownerId"`);
    await queryRunner.query(`DROP INDEX "public"."idx_Merchant_status"`);
    await queryRunner.query(`DROP TABLE "merchants"`);
  }
}
