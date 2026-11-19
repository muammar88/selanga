import * as fs from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  copyValidatedLegacyPpdbFiles,
  inspectLegacyPpdbFiles,
  LegacyPpdbRecord,
} from './ppdb-legacy-migration';

const PDF = Buffer.from('%PDF-1.4\n%%EOF\n', 'ascii');

describe('PPDB legacy file migration', () => {
  let root: string;
  let source: string;
  let destination: string;

  beforeAll(async () => {
    root = await fs.mkdtemp(join(tmpdir(), 'selanga-ppdb-migration-'));
    source = join(root, 'uploads', 'ppdb');
    destination = join(root, 'private-uploads', 'ppdb');
    await fs.mkdir(source, { recursive: true });
    await fs.writeFile(join(source, 'legacy.pdf'), PDF);
    await fs.writeFile(
      join(source, 'invalid.pdf'),
      Buffer.from('<html>not a pdf</html>'),
    );
  });

  afterAll(async () => {
    if (root.startsWith(tmpdir()) && root.includes('selanga-ppdb-migration-')) {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  const records: LegacyPpdbRecord[] = [
    {
      id: 1,
      files: { berkas_syarat: 'legacy.pdf' },
    },
    {
      id: 2,
      files: { berkas_syarat: ['invalid.pdf', 'missing.pdf'] },
    },
    {
      id: 3,
      files: { berkas_syarat: '../escape.pdf' },
    },
  ];

  it('inventories valid, invalid, missing, and unsafe files without PII', async () => {
    const report = await inspectLegacyPpdbFiles(records, source);

    expect(report.totalPendaftar).toBe(3);
    expect(report.references).toBe(4);
    expect(report.uniqueFiles).toBe(4);
    expect(report.eligibleFiles).toBe(1);
    expect(report.issues.map((issue) => issue.reason).sort()).toEqual([
      'invalid',
      'missing',
      'unsafe',
    ]);
    expect(JSON.stringify(report)).not.toContain('"name"');
    expect(JSON.stringify(report)).not.toContain('"nem"');
  });

  it('copies only validated files and verifies checksum', async () => {
    const report = await copyValidatedLegacyPpdbFiles(
      records,
      source,
      destination,
    );

    expect(report.copiedFiles).toEqual(['legacy.pdf']);
    expect(await fs.readFile(join(destination, 'legacy.pdf'))).toEqual(PDF);
    await expect(
      fs.access(join(destination, 'invalid.pdf')),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('does not overwrite an existing conflicting destination file', async () => {
    await fs.writeFile(join(destination, 'legacy.pdf'), Buffer.from('other'));
    const report = await copyValidatedLegacyPpdbFiles(
      records,
      source,
      destination,
    );

    expect(report.conflicts).toEqual(['legacy.pdf']);
    expect(await fs.readFile(join(destination, 'legacy.pdf'))).toEqual(
      Buffer.from('other'),
    );
  });

  it('validates dry-run files sequentially instead of retaining all buffers', async () => {
    const batchRecords: LegacyPpdbRecord[] = [];
    for (let index = 0; index < 20; index++) {
      const filename = `batch-${index}.pdf`;
      await fs.writeFile(join(source, filename), PDF);
      batchRecords.push({
        id: 100 + index,
        files: { berkas_syarat: filename },
      });
    }

    let activeReads = 0;
    let maxActiveReads = 0;
    const sequentialReader = async (filename: string) => {
      activeReads++;
      maxActiveReads = Math.max(maxActiveReads, activeReads);
      try {
        const buffer = await fs.readFile(filename);
        await new Promise((resolve) => setImmediate(resolve));
        return buffer;
      } finally {
        activeReads--;
      }
    };

    const report = await inspectLegacyPpdbFiles(
      batchRecords,
      source,
      sequentialReader,
    );
    expect(report.eligibleFiles).toBe(20);
    expect(maxActiveReads).toBe(1);
  });
});
