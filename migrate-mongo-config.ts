import * as dotenv from 'dotenv';

dotenv.config();

const DEFAULT_DB_NAME = 'trafect';

const rawMongoUrl = process.env.MONGODB_URI ?? 'mongodb://localhost:27017';
let databaseName = process.env.MONGODB_DB_NAME ?? DEFAULT_DB_NAME;
let mongoUrl = rawMongoUrl;

try {
  const parsedUrl = new URL(rawMongoUrl);
  if (parsedUrl.pathname && parsedUrl.pathname !== '/') {
    if (!process.env.MONGODB_DB_NAME) {
      databaseName = parsedUrl.pathname.slice(1);
    }
    parsedUrl.pathname = '/';
    mongoUrl = parsedUrl.toString().replace(/\/$/, '');
  }
} catch {
  // Ignore invalid URL parsing and use raw values.
}

export = {
  mongodb: {
    url: mongoUrl,
    databaseName,
    options: {},
  },
  moduleSystem: 'commonjs',
  migrationsDir: 'migrations',
  changelogCollectionName: 'migrations_changelog',
  migrationFileExtension: '.ts',
};
