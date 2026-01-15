import { DataSource } from 'typeorm';

console.log('NODE_ENV: ', process.env.NODE_ENV);
console.log('MIGRATION_FAKE: ', process.env.MIGRATION_FAKE);
console.log('POSTGRES_DB: ', process.env.POSTGRES_DB);

const allowFakeMigrations = (process.env.MIGRATION_FAKE ?? '').toLowerCase() === 'true';

const baseConfig = {
  type: 'postgres' as const,
  synchronize: process.env.TYPEORM_SYNC === 'true',
  logging: process.env.TYPEORM_SHOW_SQL === 'true',
  entities: [__dirname + '/../../**/*.entity.{ts,js}'],
  migrations: [
    __dirname + '/../../migrations/*.{ts,js}',
    ...(allowFakeMigrations ? [__dirname + '/../../migrations/fake/*.{ts,js}'] : []),
  ],
};

const dataSource = process.env.DATABASE_URL
  ? new DataSource({
      ...baseConfig,
      url: process.env.DATABASE_URL,
    })
  : new DataSource({
      ...baseConfig,
      host: process.env.POSTGRES_HOST ?? 'localhost',
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      username: process.env.POSTGRES_USER ?? '',
      password: process.env.POSTGRES_PASSWORD ?? '',
      database: process.env.POSTGRES_DB ?? '',
    });

export default dataSource;
