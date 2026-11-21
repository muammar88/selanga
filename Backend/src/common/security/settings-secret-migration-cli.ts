import { SettingsSecretMigrationReport } from './settings-secret-migration';

export interface SettingsSecretMigrationCliDependencies {
  dryRun: boolean;
  execute: () => Promise<SettingsSecretMigrationReport>;
  disconnect: () => Promise<void>;
  write: (message: string) => void;
}

export async function runSettingsSecretMigrationCli(
  dependencies: SettingsSecretMigrationCliDependencies,
): Promise<number> {
  let exitCode = 0;
  const mode = dependencies.dryRun ? 'dry-run' : 'apply';

  try {
    const report = await dependencies.execute();
    dependencies.write(
      JSON.stringify(
        {
          mode,
          ...report,
        },
        null,
        2,
      ),
    );

    if (
      report.failures > 0 ||
      report.conflicts > 0 ||
      report.malformedFields > 0 ||
      report.wrongKeyFields > 0
    ) {
      exitCode = 1;
    }
  } catch (error) {
    exitCode = 1;
    dependencies.write(formatMigrationFailure(mode, error));
  }

  try {
    await dependencies.disconnect();
  } catch {
    exitCode = 1;
    dependencies.write(formatSafeFailure(mode, 'DATABASE_DISCONNECT_FAILED'));
  }

  return exitCode;
}

export function formatMigrationFailure(mode: string, error: unknown): string {
  return formatSafeFailure(mode, getSafeErrorCode(error));
}

function formatSafeFailure(mode: string, code: string): string {
  return JSON.stringify(
    {
      mode,
      status: 'failed',
      code,
    },
    null,
    2,
  );
}

function getSafeErrorCode(error: unknown): string {
  if (!error || typeof error !== 'object') return 'MIGRATION_FAILED';

  const candidate = error as { code?: unknown; name?: unknown };
  if (
    typeof candidate.code === 'string' &&
    /^[A-Za-z][A-Za-z0-9_]{2,64}$/.test(candidate.code)
  ) {
    return candidate.code;
  }
  if (
    typeof candidate.name === 'string' &&
    /^[A-Za-z][A-Za-z0-9_]{2,64}$/.test(candidate.name)
  ) {
    return candidate.name;
  }
  return 'MIGRATION_FAILED';
}
