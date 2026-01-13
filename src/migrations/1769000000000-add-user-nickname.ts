import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserNickname1769000000000 implements MigrationInterface {
  name = 'AddUserNickname1769000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "nick_name" character varying`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "nick_name"`);
  }
}
