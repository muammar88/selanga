import * as fs from 'node:fs';
import * as path from 'node:path';

export async function makeWorkspaceWritable(workspace: string) {
  const visit = async (target: string) => {
    const stats = await fs.promises.lstat(target);
    if (stats.isDirectory()) {
      await fs.promises.chmod(target, (stats.mode & 0o777) | 0o700);
      const entries = await fs.promises.readdir(target, {
        withFileTypes: true,
      });
      for (const entry of entries) {
        await visit(path.join(target, entry.name));
      }
      return;
    }
    if (stats.isFile()) {
      await fs.promises.chmod(target, (stats.mode & 0o777) | 0o600);
    }
  };

  await visit(workspace);
}
