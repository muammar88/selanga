import { createHash } from 'crypto';
import { createReadStream } from 'fs';
import * as fs from 'fs/promises';
import { dirname, join, resolve } from 'path';
import {
  formatFromFilename,
  isSafePpdbFilename,
  mimeTypeForFormat,
  normalizePpdbFileReferences,
  PPDB_MAX_FILE_SIZE,
  validatePpdbFileBuffer,
} from './ppdb-file.security';

export interface LegacyPpdbRecord {
  id: number;
  files: unknown;
}

export interface LegacyFileIssue {
  pendaftarId: number;
  filename: string;
  reason: 'unsafe' | 'missing' | 'invalid';
}

export interface LegacyInventory {
  totalPendaftar: number;
  references: number;
  uniqueFiles: number;
  eligibleFiles: number;
  issues: LegacyFileIssue[];
}

export interface LegacyCopyResult extends LegacyInventory {
  copiedFiles: string[];
  alreadyPresentFiles: string[];
  conflicts: string[];
}

interface ValidatedLegacyFile {
  valid: true;
  buffer: Buffer;
  checksum: string;
}

interface InvalidLegacyFile {
  valid: false;
  reason: LegacyFileIssue['reason'];
}

type LegacyFileResult = ValidatedLegacyFile | InvalidLegacyFile;
type LegacyFileReader = (filename: string) => Promise<Buffer>;

const readFile: LegacyFileReader = (filename) => fs.readFile(filename);

function hashBuffer(buffer: Buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function hashFile(filename: string) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(filename)) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

function collectReferences(records: LegacyPpdbRecord[]) {
  const referencesByFile = new Map<string, number[]>();
  let references = 0;

  for (const record of records) {
    for (const filename of normalizePpdbFileReferences(record.files)) {
      references++;
      const pendaftarIds = referencesByFile.get(filename) || [];
      pendaftarIds.push(record.id);
      referencesByFile.set(filename, pendaftarIds);
    }
  }

  return { referencesByFile, references };
}

function addIssues(
  issues: LegacyFileIssue[],
  pendaftarIds: number[],
  filename: string,
  reason: LegacyFileIssue['reason'],
) {
  for (const pendaftarId of pendaftarIds) {
    issues.push({ pendaftarId, filename, reason });
  }
}

async function readAndValidateLegacyFile(
  sourceDirectory: string,
  filename: string,
  fileReader: LegacyFileReader,
): Promise<LegacyFileResult> {
  const format = formatFromFilename(filename);
  if (!format || !isSafePpdbFilename(filename)) {
    return { valid: false, reason: 'unsafe' };
  }

  const filePath = resolve(sourceDirectory, filename);
  if (dirname(filePath) !== resolve(sourceDirectory)) {
    return { valid: false, reason: 'unsafe' };
  }

  let buffer: Buffer;
  try {
    // The caller finishes validating and copying this file before reading the
    // next one, so only one document body is resident at a time.
    buffer = await fileReader(filePath);
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      return { valid: false, reason: 'missing' };
    }
    throw error;
  }

  if (buffer.length === 0 || buffer.length > PPDB_MAX_FILE_SIZE) {
    return { valid: false, reason: 'invalid' };
  }

  try {
    validatePpdbFileBuffer({
      buffer,
      size: buffer.length,
      originalname: filename,
      mimetype: mimeTypeForFormat(format),
    } as Express.Multer.File);
  } catch {
    return { valid: false, reason: 'invalid' };
  }

  return {
    valid: true,
    buffer,
    checksum: hashBuffer(buffer),
  };
}

async function writeExclusiveDestination(
  destinationPath: string,
  buffer: Buffer,
) {
  const handle = await fs.open(destinationPath, 'wx');
  let closed = false;

  try {
    await handle.writeFile(buffer);
    await handle.close();
    closed = true;
  } catch (error) {
    if (!closed) {
      await handle.close().catch(() => undefined);
    }
    try {
      await fs.unlink(destinationPath);
    } catch (cleanupError: any) {
      if (cleanupError?.code !== 'ENOENT') {
        throw new Error(
          `Failed to clean a partial migration copy: ${destinationPath}`,
        );
      }
    }
    throw error;
  }
}

export async function inspectLegacyPpdbFiles(
  records: LegacyPpdbRecord[],
  sourceDirectory: string,
  fileReader: LegacyFileReader = readFile,
): Promise<LegacyInventory> {
  const { referencesByFile, references } = collectReferences(records);
  const issues: LegacyFileIssue[] = [];
  let eligibleFiles = 0;

  for (const [filename, pendaftarIds] of referencesByFile) {
    const result = await readAndValidateLegacyFile(
      sourceDirectory,
      filename,
      fileReader,
    );
    if (!result.valid) {
      addIssues(issues, pendaftarIds, filename, result.reason);
      continue;
    }
    eligibleFiles++;
  }

  return {
    totalPendaftar: records.length,
    references,
    uniqueFiles: referencesByFile.size,
    eligibleFiles,
    issues,
  };
}

export async function copyValidatedLegacyPpdbFiles(
  records: LegacyPpdbRecord[],
  sourceDirectory: string,
  destinationDirectory: string,
  fileReader: LegacyFileReader = readFile,
): Promise<LegacyCopyResult> {
  const { referencesByFile, references } = collectReferences(records);
  const result: LegacyCopyResult = {
    totalPendaftar: records.length,
    references,
    uniqueFiles: referencesByFile.size,
    eligibleFiles: 0,
    issues: [],
    copiedFiles: [],
    alreadyPresentFiles: [],
    conflicts: [],
  };
  let destinationReady = false;

  for (const [filename, pendaftarIds] of referencesByFile) {
    const validation = await readAndValidateLegacyFile(
      sourceDirectory,
      filename,
      fileReader,
    );
    if (!validation.valid) {
      addIssues(result.issues, pendaftarIds, filename, validation.reason);
      continue;
    }

    result.eligibleFiles++;
    if (!destinationReady) {
      await fs.mkdir(destinationDirectory, { recursive: true });
      destinationReady = true;
    }

    const destinationPath = join(destinationDirectory, filename);
    try {
      await writeExclusiveDestination(destinationPath, validation.buffer);
    } catch (error: any) {
      if (error?.code !== 'EEXIST') throw error;

      const existingChecksum = await hashFile(destinationPath);
      if (existingChecksum === validation.checksum) {
        result.alreadyPresentFiles.push(filename);
      } else {
        result.conflicts.push(filename);
      }
      continue;
    }

    if ((await hashFile(destinationPath)) !== validation.checksum) {
      await fs.unlink(destinationPath);
      throw new Error(`Checksum verification failed for ${filename}.`);
    }
    result.copiedFiles.push(filename);
  }

  return result;
}
