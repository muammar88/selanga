// Creates a fresh local database; never resets or seeds the application's database.
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

async function main() {
  const source = new URL(process.env.DATABASE_URL);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(source.hostname)) {
    throw new Error('Verification requires a local PostgreSQL server.');
  }
  const name = `selanga_issue064_test_${Date.now()}`;
  source.pathname = '/postgres';
  source.searchParams.set('connect_timeout', '5');
  const maintenance = new PrismaClient({ datasourceUrl: source.toString() });
  const target = new URL(source);
  target.pathname = `/${name}`;
  const env = {
    ...process.env,
    DATABASE_URL: target.toString(),
    MOBILE_ATTENDANCE_INTEGRATION_DATABASE_URL: target.toString(),
    DATABASE_URL_INTEGRATION: target.toString(),
  };
  let created = false;
  try {
    await maintenance.$executeRawUnsafe(`CREATE DATABASE "${name}"`);
    created = true;
    console.log(`Created isolated test database: ${name}`);
    const commands = [
      ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'],
      ['node_modules/jest/bin/jest.js', '--runInBand', 'mobile-employee-attendance.integration.spec.ts'],
      ['node_modules/jest/bin/jest.js', '--config', 'test/jest-seeds.json', '--runInBand'],
    ];
    for (const args of commands) {
      const result = spawnSync(process.execPath, args, {
        cwd: path.resolve(__dirname, '..'), env, stdio: 'inherit',
      });
      if (result.error) throw result.error;
      if (result.status !== 0) {
        process.exitCode = result.status || 1;
        break;
      }
    }
  } finally {
    // Only this process's newly created, strictly named test database is removed.
    if (created && /^selanga_issue064_test_\d+$/.test(name) && target.pathname === `/${name}`) {
      await maintenance.$executeRawUnsafe(`DROP DATABASE "${name}" WITH (FORCE)`);
      console.log(`Removed isolated test database: ${name}`);
    }
    await maintenance.$disconnect();
  }
}

main().catch(error => {
  console.error('Database verification failed:', error.code || error.name);
  process.exitCode = 1;
});
