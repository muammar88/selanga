import {
  SettingsSecretDecryptionError,
  SettingsSecretEncryption,
  SettingsSecretFormatError,
} from './settings-secret-encryption';

const SECRET_FIELDS = ['access_token', 'refresh_token'] as const;
type SecretField = (typeof SECRET_FIELDS)[number];

interface SekolahSecrets {
  id: number;
  access_token: string | null;
  refresh_token: string | null;
}

export interface SettingsSecretMigrationDatabase {
  sekolah: {
    findMany(args: {
      where: {
        OR: Array<Partial<Record<SecretField, { not: null }>>>;
      };
      orderBy: { id: 'asc' };
      take: number;
      skip?: number;
      select: {
        id: true;
        access_token: true;
        refresh_token: true;
      };
    }): Promise<SekolahSecrets[]>;
    updateMany(args: {
      where: {
        id: number;
        access_token: string | null;
        refresh_token: string | null;
      };
      data: Partial<Record<SecretField, string>>;
    }): Promise<{ count: number }>;
  };
}

export interface SettingsSecretMigrationOptions {
  dryRun: boolean;
  batchSize?: number;
}

export interface SettingsSecretMigrationReport {
  rowsScanned: number;
  recordsUpdated: number;
  legacyFieldsEncrypted: number;
  alreadyEncryptedFields: number;
  emptyFieldsSkipped: number;
  malformedFields: number;
  wrongKeyFields: number;
  conflicts: number;
  failures: number;
}

export async function migrateSettingsSecrets(
  database: SettingsSecretMigrationDatabase,
  encryption: SettingsSecretEncryption,
  options: SettingsSecretMigrationOptions,
): Promise<SettingsSecretMigrationReport> {
  const batchSize = options.batchSize ?? 100;
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1000) {
    throw new Error('Ukuran batch migrasi harus antara 1 dan 1000');
  }

  const report: SettingsSecretMigrationReport = {
    rowsScanned: 0,
    recordsUpdated: 0,
    legacyFieldsEncrypted: 0,
    alreadyEncryptedFields: 0,
    emptyFieldsSkipped: 0,
    malformedFields: 0,
    wrongKeyFields: 0,
    conflicts: 0,
    failures: 0,
  };

  let skip = 0;

  while (true) {
    const records = await database.sekolah.findMany({
      where: {
        OR: [{ access_token: { not: null } }, { refresh_token: { not: null } }],
      },
      orderBy: { id: 'asc' },
      take: batchSize,
      ...(skip > 0 && { skip }),
      select: {
        id: true,
        access_token: true,
        refresh_token: true,
      },
    });

    for (const record of records) {
      report.rowsScanned += 1;
      const nextValues: Partial<Record<SecretField, string>> = {};
      let rowHasFailure = false;

      for (const field of SECRET_FIELDS) {
        const currentValue = record[field];
        if (currentValue == null || currentValue.length === 0) {
          report.emptyFieldsSkipped += 1;
          continue;
        }

        if (encryption.isEnvelope(currentValue)) {
          try {
            encryption.decrypt(currentValue);
            report.alreadyEncryptedFields += 1;
          } catch (error) {
            rowHasFailure = true;
            if (error instanceof SettingsSecretDecryptionError) {
              report.wrongKeyFields += 1;
            } else if (error instanceof SettingsSecretFormatError) {
              report.malformedFields += 1;
            }
          }
          continue;
        }

        report.legacyFieldsEncrypted += 1;
        nextValues[field] = encryption.encrypt(currentValue);
      }

      if (rowHasFailure) {
        report.failures += 1;
        continue;
      }

      if (Object.keys(nextValues).length === 0 || options.dryRun) {
        continue;
      }

      const updated = await database.sekolah.updateMany({
        where: {
          id: record.id,
          access_token: record.access_token,
          refresh_token: record.refresh_token,
        },
        data: nextValues,
      });

      if (updated.count === 1) {
        report.recordsUpdated += 1;
      } else {
        report.conflicts += 1;
      }
    }

    if (records.length < batchSize) break;
    skip += records.length;
  }

  return report;
}
