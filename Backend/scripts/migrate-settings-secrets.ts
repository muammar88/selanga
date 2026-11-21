import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  SETTINGS_ENCRYPTION_KEY_ENV,
  SETTINGS_ENCRYPTION_KEY_VERSION_ENV,
  SettingsSecretEncryption,
} from '../src/common/security/settings-secret-encryption';
import { runSettingsSecretMigrationCli } from '../src/common/security/settings-secret-migration-cli';
import {
  migrateSettingsSecrets,
  SettingsSecretMigrationDatabase,
} from '../src/common/security/settings-secret-migration';

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const encryption = new SettingsSecretEncryption(
    process.env[SETTINGS_ENCRYPTION_KEY_ENV],
    process.env[SETTINGS_ENCRYPTION_KEY_VERSION_ENV] || '1',
  );
  const prisma = new PrismaClient();

  process.exitCode = await runSettingsSecretMigrationCli({
    dryRun,
    execute: () =>
      migrateSettingsSecrets(
        prisma as unknown as SettingsSecretMigrationDatabase,
        encryption,
        { dryRun },
      ),
    disconnect: () => prisma.$disconnect(),
    write: (message) => console.log(message),
  });
}

void main().catch(() => {
  console.error(
    JSON.stringify(
      {
        mode: process.argv.includes('--dry-run') ? 'dry-run' : 'apply',
        status: 'failed',
        code: 'MIGRATION_START_FAILED',
      },
      null,
      2,
    ),
  );
  process.exitCode = 1;
});
