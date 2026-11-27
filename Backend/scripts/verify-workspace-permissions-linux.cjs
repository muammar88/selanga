const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  makeWorkspaceWritable,
} = require('../dist/mobile-build/workspace-permissions.js');

async function main() {
  assert.equal(
    process.platform,
    'linux',
    'This verification must run on Linux',
  );
  assert.notEqual(
    process.getuid(),
    0,
    'This verification must run as non-root',
  );

  const root = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), 'selanga-linux-permissions-'),
  );
  const sourceRoot = path.join(root, 'source');
  const workspace = path.join(root, 'workspace');
  const nested = path.join(workspace, 'android', 'app', 'src', 'main');
  const source = path.join(sourceRoot, 'icon.png');
  const target = path.join(nested, 'ic_launcher.png');

  try {
    await fs.promises.mkdir(sourceRoot, { recursive: true });
    await fs.promises.mkdir(nested, { recursive: true });
    await fs.promises.writeFile(source, 'original');
    await fs.promises.chmod(source, 0o444);
    await fs.promises.copyFile(source, target);

    await assert.rejects(
      fs.promises.writeFile(target, 'blocked'),
      (error) => error.code === 'EACCES',
    );

    await makeWorkspaceWritable(workspace);
    await fs.promises.writeFile(target, 'replacement');
    assert.equal(await fs.promises.readFile(target, 'utf8'), 'replacement');

    await assert.rejects(
      fs.promises.writeFile(source, 'blocked'),
      (error) => error.code === 'EACCES',
    );

    console.log(
      JSON.stringify({
        platform: process.platform,
        uid: process.getuid(),
        copyModePreservedReadOnly: true,
        workspaceWritableAfterNormalization: true,
        sourceRemainsReadOnly: true,
      }),
    );
  } finally {
    await fs.promises.rm(root, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
