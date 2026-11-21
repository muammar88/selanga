import { SettingsSecretMigrationReport } from './settings-secret-migration';
import { runSettingsSecretMigrationCli } from './settings-secret-migration-cli';

const successfulReport: SettingsSecretMigrationReport = {
  rowsScanned: 1,
  recordsUpdated: 1,
  legacyFieldsEncrypted: 1,
  alreadyEncryptedFields: 0,
  emptyFieldsSkipped: 0,
  malformedFields: 0,
  wrongKeyFields: 0,
  conflicts: 0,
  failures: 0,
};

describe('runSettingsSecretMigrationCli', () => {
  it('prints only the migration report on success', async () => {
    const output: string[] = [];

    const exitCode = await runSettingsSecretMigrationCli({
      dryRun: true,
      execute: async () => successfulReport,
      disconnect: async () => undefined,
      write: (message) => output.push(message),
    });

    expect(exitCode).toBe(0);
    expect(JSON.parse(output[0])).toEqual({
      mode: 'dry-run',
      ...successfulReport,
    });
  });

  it('sanitizes a rejected Prisma error and exits with failure', async () => {
    const output: string[] = [];
    const rawError = Object.assign(
      new Error(
        'query failed access_token=dummy-access refresh_token=dummy-refresh',
      ),
      { code: 'P2025' },
    );

    const exitCode = await runSettingsSecretMigrationCli({
      dryRun: false,
      execute: async () => {
        throw rawError;
      },
      disconnect: async () => undefined,
      write: (message) => output.push(message),
    });

    expect(exitCode).toBe(1);
    expect(JSON.parse(output[0])).toEqual({
      mode: 'apply',
      status: 'failed',
      code: 'P2025',
    });
    expect(output.join('\n')).not.toContain('dummy-access');
    expect(output.join('\n')).not.toContain('dummy-refresh');
  });

  it('sanitizes disconnect failures and still exits with failure', async () => {
    const output: string[] = [];

    const exitCode = await runSettingsSecretMigrationCli({
      dryRun: true,
      execute: async () => successfulReport,
      disconnect: async () => {
        throw new Error('connection string dummy-secret-value');
      },
      write: (message) => output.push(message),
    });

    expect(exitCode).toBe(1);
    expect(JSON.parse(output[1])).toEqual({
      mode: 'dry-run',
      status: 'failed',
      code: 'DATABASE_DISCONNECT_FAILED',
    });
    expect(output.join('\n')).not.toContain('dummy-secret-value');
  });

  it('exits with failure when the report contains unsafe records', async () => {
    const exitCode = await runSettingsSecretMigrationCli({
      dryRun: false,
      execute: async () => ({
        ...successfulReport,
        malformedFields: 1,
        failures: 1,
      }),
      disconnect: async () => undefined,
      write: () => undefined,
    });

    expect(exitCode).toBe(1);
  });
});
