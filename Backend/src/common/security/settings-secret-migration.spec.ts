import { SettingsSecretEncryption } from './settings-secret-encryption';
import {
  migrateSettingsSecrets,
  SettingsSecretMigrationDatabase,
} from './settings-secret-migration';

interface TestRow {
  id: number;
  access_token: string | null;
  refresh_token: string | null;
}

class FakeDatabase implements SettingsSecretMigrationDatabase {
  updateCountOverride: number | null = null;
  writes = 0;

  constructor(public rows: TestRow[]) {}

  readonly sekolah = {
    findMany: async (args: {
      take: number;
      skip?: number;
    }): Promise<TestRow[]> => {
      return this.rows.slice(args.skip ?? 0, (args.skip ?? 0) + args.take);
    },
    updateMany: async (args: {
      where: TestRow;
      data: Partial<Pick<TestRow, 'access_token' | 'refresh_token'>>;
    }): Promise<{ count: number }> => {
      if (this.updateCountOverride !== null) {
        return { count: this.updateCountOverride };
      }

      const row = this.rows.find(
        (candidate) =>
          candidate.id === args.where.id &&
          candidate.access_token === args.where.access_token &&
          candidate.refresh_token === args.where.refresh_token,
      );
      if (!row) return { count: 0 };

      Object.assign(row, args.data);
      this.writes += 1;
      return { count: 1 };
    },
  };
}

describe('migrateSettingsSecrets', () => {
  const encryption = new SettingsSecretEncryption(
    Buffer.alloc(32, 3).toString('base64'),
    'migration-test',
  );

  it('reports counts in dry-run without writing', async () => {
    const database = new FakeDatabase([
      {
        id: 1,
        access_token: 'dummy-legacy-access',
        refresh_token: null,
      },
      {
        id: 2,
        access_token: '',
        refresh_token: encryption.encrypt('dummy-encrypted-refresh'),
      },
    ]);

    const report = await migrateSettingsSecrets(database, encryption, {
      dryRun: true,
    });

    expect(report).toEqual({
      rowsScanned: 2,
      recordsUpdated: 0,
      legacyFieldsEncrypted: 1,
      alreadyEncryptedFields: 1,
      emptyFieldsSkipped: 2,
      malformedFields: 0,
      wrongKeyFields: 0,
      conflicts: 0,
      failures: 0,
    });
    expect(database.writes).toBe(0);
  });

  it('encrypts legacy values and is idempotent on rerun', async () => {
    const database = new FakeDatabase([
      {
        id: 1,
        access_token: 'dummy-legacy-access',
        refresh_token: 'dummy-legacy-refresh',
      },
      {
        id: 2,
        access_token: encryption.encrypt('dummy-access'),
        refresh_token: null,
      },
    ]);

    const first = await migrateSettingsSecrets(database, encryption, {
      dryRun: false,
      batchSize: 1,
    });
    expect(first.recordsUpdated).toBe(1);
    expect(encryption.decrypt(database.rows[0].access_token!)).toBe(
      'dummy-legacy-access',
    );
    expect(encryption.decrypt(database.rows[0].refresh_token!)).toBe(
      'dummy-legacy-refresh',
    );

    const second = await migrateSettingsSecrets(database, encryption, {
      dryRun: false,
    });
    expect(second.recordsUpdated).toBe(0);
    expect(database.writes).toBe(1);
  });

  it('rejects malformed envelopes and does not overwrite the row', async () => {
    const malformed =
      'selanga-settings:v1:migration-test:not-valid:tag:ciphertext';
    const database = new FakeDatabase([
      {
        id: 1,
        access_token: malformed,
        refresh_token: 'dummy-plaintext',
      },
    ]);

    const report = await migrateSettingsSecrets(database, encryption, {
      dryRun: false,
    });

    expect(report.malformedFields).toBe(1);
    expect(report.failures).toBe(1);
    expect(report.recordsUpdated).toBe(0);
    expect(database.rows[0].refresh_token).toBe('dummy-plaintext');
  });

  it('reports wrong-key ciphertext without re-encrypting it', async () => {
    const otherEncryption = new SettingsSecretEncryption(
      Buffer.alloc(32, 8).toString('base64'),
      'migration-test',
    );
    const database = new FakeDatabase([
      {
        id: 1,
        access_token: otherEncryption.encrypt('dummy-token'),
        refresh_token: null,
      },
    ]);

    const report = await migrateSettingsSecrets(database, encryption, {
      dryRun: false,
    });

    expect(report.wrongKeyFields).toBe(1);
    expect(report.failures).toBe(1);
    expect(database.writes).toBe(0);
  });

  it('reports a conditional update conflict', async () => {
    const database = new FakeDatabase([
      {
        id: 1,
        access_token: 'dummy-legacy',
        refresh_token: null,
      },
    ]);
    database.updateCountOverride = 0;

    const report = await migrateSettingsSecrets(database, encryption, {
      dryRun: false,
    });

    expect(report.conflicts).toBe(1);
    expect(report.recordsUpdated).toBe(0);
  });
});
