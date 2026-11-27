import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { SourceSnapshotService } from './source-snapshot.service';

describe('SourceSnapshotService', () => {
  let root: string;
  let source: string;
  let privateRoot: string;

  beforeEach(async () => {
    root = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'selanga-073-'));
    source = path.join(root, 'Mobile');
    privateRoot = path.join(root, 'private');
    await fs.promises.mkdir(path.join(source, 'lib'), { recursive: true });
    await fs.promises.mkdir(path.join(source, '.git'), { recursive: true });
    await fs.promises.mkdir(path.join(source, 'config'), { recursive: true });
    await fs.promises.writeFile(
      path.join(source, 'lib', 'main.dart'),
      'void main() {}',
    );
    await fs.promises.writeFile(
      path.join(source, 'lib', 'uncommitted-change.dart'),
      'const local = true;',
    );
    await fs.promises.writeFile(path.join(source, '.git', 'HEAD'), 'secret');
    await fs.promises.writeFile(
      path.join(source, 'config', 'local-device.json'),
      '{"token":"secret"}',
    );
    await fs.promises.writeFile(path.join(source, 'release.jks'), 'secret');
  });

  afterEach(async () => {
    await fs.promises.rm(root, { recursive: true, force: true });
  });

  it('copies uncommitted source locally while excluding git, local config, and keys', async () => {
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'MOBILE_SOURCE_ROOT') return source;
        if (key === 'PRIVATE_STORAGE_ROOT') return privateRoot;
        return undefined;
      }),
    } as unknown as ConfigService;
    const service = new SourceSnapshotService(config);

    const snapshot = await service.create(
      '00000000-0000-4000-8000-000000000073',
    );

    expect(
      await fs.promises.readFile(
        path.join(snapshot.path, 'lib', 'uncommitted-change.dart'),
        'utf8',
      ),
    ).toBe('const local = true;');
    await expect(
      fs.promises.access(path.join(snapshot.path, '.git')),
    ).rejects.toBeDefined();
    await expect(
      fs.promises.access(path.join(snapshot.path, 'config', 'local-device.json')),
    ).rejects.toBeDefined();
    await expect(
      fs.promises.access(path.join(snapshot.path, 'release.jks')),
    ).rejects.toBeDefined();
    expect(snapshot.manifestHash).toHaveLength(64);
    expect(snapshot.fileCount).toBeGreaterThanOrEqual(2);

    const workspace = path.join(root, 'workspace-valid');
    await service.copyToWorkspace(
      '00000000-0000-4000-8000-000000000073',
      workspace,
      snapshot.manifestHash,
    );
    expect(
      await fs.promises.readFile(
        path.join(workspace, 'lib', 'uncommitted-change.dart'),
        'utf8',
      ),
    ).toBe('const local = true;');
    await expect(
      fs.promises.access(
        path.join(workspace, '.selanga-source-manifest.json'),
      ),
    ).rejects.toBeDefined();
  });

  it('rejects a snapshot whose content changes before workspace copy', async () => {
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'MOBILE_SOURCE_ROOT') return source;
        if (key === 'PRIVATE_STORAGE_ROOT') return privateRoot;
        return undefined;
      }),
    } as unknown as ConfigService;
    const service = new SourceSnapshotService(config);
    const jobId = '00000000-0000-4000-8000-000000000074';
    const snapshot = await service.create(jobId);
    await fs.promises.appendFile(
      path.join(snapshot.path, 'lib', 'main.dart'),
      '\n// changed after snapshot',
    );

    await expect(
      service.copyToWorkspace(jobId, path.join(root, 'workspace-invalid'), snapshot.manifestHash),
    ).rejects.toThrow('Integritas snapshot source berubah');
  });
});
