import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

const EXCLUDED_DIRECTORIES = new Set([
  '.git',
  '.dart_tool',
  '.gradle',
  'build',
  'Pods',
]);
const EXCLUDED_FILE_PATTERNS = [
  /^\.env(?:\.|$)/,
  /^\.selanga-source-manifest\.json$/,
  /^local\.properties$/,
  /^key\.properties$/,
  /^local-device\.json$/,
  /\.(?:jks|keystore)$/i,
];

export class SourceSnapshotIntegrityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SourceSnapshotIntegrityError';
  }
}

@Injectable()
export class SourceSnapshotService {
  private readonly sourceRoot: string;
  private readonly snapshotRoot: string;

  constructor(private readonly config: ConfigService) {
    this.sourceRoot = path.resolve(
      this.config.get<string>('MOBILE_SOURCE_ROOT')?.trim() ||
        path.join(process.cwd(), '..', 'Mobile'),
    );
    const privateRoot = path.resolve(
      this.config.get<string>('PRIVATE_STORAGE_ROOT')?.trim() ||
        path.join(process.cwd(), 'private-storage'),
    );
    this.snapshotRoot = path.join(privateRoot, 'app-build-sources');
  }

  async create(jobId: string) {
    const destination = this.contained(this.snapshotRoot, jobId);
    const staging = `${destination}.staging`;
    await fs.promises.rm(staging, { recursive: true, force: true });
    await fs.promises.mkdir(staging, { recursive: true });
    try {
      await this.copyTree(this.sourceRoot, staging);
      const manifest = await this.manifest(staging);
      await fs.promises.writeFile(
        path.join(staging, '.selanga-source-manifest.json'),
        JSON.stringify(manifest, null, 2),
      );
      await fs.promises.rm(destination, { recursive: true, force: true });
      await fs.promises.rename(staging, destination);
      return {
        path: destination,
        manifestHash: this.hash(JSON.stringify(manifest)),
        fileCount: manifest.files.length,
        baseRevision: this.readHeadRevision(),
      };
    } catch (error) {
      await fs.promises.rm(staging, { recursive: true, force: true });
      throw new InternalServerErrorException(
        'Gagal membuat snapshot source aplikasi',
      );
    }
  }

  async copyToWorkspace(
    jobId: string,
    workspace: string,
    expectedManifestHash?: string,
  ) {
    const source = this.contained(this.snapshotRoot, jobId);
    try {
      await fs.promises.access(source, fs.constants.R_OK);
    } catch {
      throw new SourceSnapshotIntegrityError(
        'Snapshot source untuk job tidak ditemukan',
      );
    }
    await fs.promises.mkdir(workspace, { recursive: true });
    await this.copyTree(source, workspace);
    if (expectedManifestHash) {
      const manifest = await this.manifest(workspace);
      const actualHash = this.hash(JSON.stringify(manifest));
      if (actualHash !== expectedManifestHash) {
        throw new SourceSnapshotIntegrityError(
          'Integritas snapshot source berubah sebelum kompilasi',
        );
      }
    }
    return workspace;
  }

  async remove(jobId: string) {
    await fs.promises.rm(this.contained(this.snapshotRoot, jobId), {
      recursive: true,
      force: true,
    });
  }

  async manifest(root: string) {
    const files: Array<{ path: string; sha256: string; size: number }> = [];
    const visit = async (directory: string) => {
      const entries = await fs.promises.readdir(directory, {
        withFileTypes: true,
      });
      for (const entry of entries) {
        const absolute = path.join(directory, entry.name);
        const relative = path
          .relative(root, absolute)
          .split(path.sep)
          .join('/');
        if (entry.isDirectory()) {
          if (!EXCLUDED_DIRECTORIES.has(entry.name)) await visit(absolute);
          continue;
        }
        if (
          !entry.isFile() ||
          EXCLUDED_FILE_PATTERNS.some((pattern) => pattern.test(entry.name))
        ) {
          continue;
        }
        const content = await fs.promises.readFile(absolute);
        files.push({
          path: relative,
          sha256: createHash('sha256').update(content).digest('hex'),
          size: content.byteLength,
        });
      }
    };
    await visit(root);
    files.sort((left, right) => left.path.localeCompare(right.path));
    return { files };
  }

  private async copyTree(source: string, destination: string) {
    await fs.promises.mkdir(destination, { recursive: true });
    const entries = await fs.promises.readdir(source, { withFileTypes: true });
    for (const entry of entries) {
      if (
        entry.isDirectory() &&
        EXCLUDED_DIRECTORIES.has(entry.name)
      ) {
        continue;
      }
      if (
        entry.isFile() &&
        EXCLUDED_FILE_PATTERNS.some((pattern) => pattern.test(entry.name))
      ) {
        continue;
      }
      const from = path.join(source, entry.name);
      const to = path.join(destination, entry.name);
      if (entry.isDirectory()) {
        await this.copyTree(from, to);
      } else if (entry.isFile()) {
        await fs.promises.copyFile(from, to);
      }
    }
  }

  private readHeadRevision() {
    const configured = this.config.get<string>('SOURCE_REVISION')?.trim();
    if (configured && configured !== 'unknown') return configured;
    try {
      return execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: this.sourceRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    } catch {
      return null;
    }
  }

  private contained(root: string, name: string) {
    const resolvedRoot = path.resolve(root);
    const target = path.resolve(resolvedRoot, name);
    if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
      throw new InternalServerErrorException('Path snapshot tidak valid');
    }
    return target;
  }

  private hash(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }
}
