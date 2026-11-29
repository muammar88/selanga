const remediation =
  require('../../scripts/remediate-issue081-jabatan-relations.cjs') as {
    normalizeRoleName(value: unknown): string;
    parseArguments(argv: string[]): {
      apply: boolean;
      mappingPath: string | null;
    };
    validateApplyOptions(
      options: Record<string, unknown>,
      mapping: Record<string, unknown>,
      plan: { items: Array<{ pegawaiId: number; status: string }> },
      inventory: Array<{ pegawaiId: number }>,
    ): void;
  };

describe('Issue 081 remediation tool guards', () => {
  it('is dry-run by default', () => {
    expect(remediation.parseArguments([]).apply).toBe(false);
    expect(remediation.parseArguments(['--mapping', 'mapping.json'])).toEqual(
      expect.objectContaining({
        apply: false,
        mappingPath: 'mapping.json',
      }),
    );
  });

  it('normalizes role names only for candidate discovery', () => {
    expect(remediation.normalizeRoleName('  GURU   Tahunan ')).toBe(
      'guru tahunan',
    );
    expect(remediation.normalizeRoleName(null)).toBe('');
  });

  it('refuses stale mappings and mismatches outside the explicit mapping', () => {
    const applyOptions = {
      mappingPath: 'mapping.json',
      confirmDatabase: 'selanga_example',
      confirmJob: 'job-1',
      confirmBackup: 'backup.dump',
      confirmApproval: 'ISSUE081_FIX_APPROVED',
      releaseFile: 'unused-issue081-release.json',
      expectedRelease: 'a'.repeat(40),
    };
    const mapping = { database: 'selanga_example', jobId: 'job-1' };

    expect(() =>
      remediation.validateApplyOptions(
        applyOptions,
        mapping,
        {
          items: [{ pegawaiId: 101, status: 'STALE' }],
        },
        [{ pegawaiId: 101 }],
      ),
    ).toThrow('belum aman');

    expect(() =>
      remediation.validateApplyOptions(
        applyOptions,
        mapping,
        {
          items: [{ pegawaiId: 101, status: 'FIX_READY' }],
        },
        [{ pegawaiId: 101 }, { pegawaiId: 102 }],
      ),
    ).toThrow('tidak masuk mapping');
  });

  it('accepts a fully approved, complete, already-safe mapping', () => {
    expect(() =>
      remediation.validateApplyOptions(
        {
          mappingPath: 'mapping.json',
          confirmDatabase: 'selanga_example',
          confirmJob: 'job-1',
          confirmBackup: 'backup.dump',
          confirmApproval: 'ISSUE081_FIX_APPROVED',
          releaseFile: 'unused-issue081-release.json',
          expectedRelease: 'a'.repeat(40),
        },
        { database: 'selanga_example', jobId: 'job-1' },
        {
          items: [
            { pegawaiId: 101, status: 'FIX_READY' },
            { pegawaiId: 102, status: 'ALREADY_FIXED' },
          ],
        },
        [{ pegawaiId: 101 }],
      ),
    ).not.toThrow();
  });
});
