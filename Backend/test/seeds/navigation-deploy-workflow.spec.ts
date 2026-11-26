import { readFileSync } from 'fs';
import { resolve } from 'path';

type WorkflowStep = {
  name?: string;
  id?: string;
  run?: string;
  uses?: string;
  with?: Record<string, unknown>;
};

const yaml = require('js-yaml') as {
  load(source: string): Record<string, any>;
};

const root = resolve(__dirname, '../../..');
const workflow = yaml.load(
  readFileSync(resolve(root, '.github/workflows/main.yml'), 'utf8'),
);
const backendDeploy = readFileSync(
  resolve(root, 'scripts/deploy-backend-production.sh'),
  'utf8',
);
const steps = workflow.jobs.deploy.steps as WorkflowStep[];

function stepIndex(name: string): number {
  const index = steps.findIndex((step) => step.name === name);
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
}

describe('navigation deployment workflow', () => {
  it('packages only release navigation sources and verifies their SHA/checksum', () => {
    const packageStep = steps[stepIndex('Prepare navigation sync package')];
    const deployStep = steps[stepIndex('Deploy backend and frontend')];
    const packageCommand = packageStep.run ?? '';
    const deployScript = String(deployStep.with?.script ?? '');

    for (const source of [
      'Backend/scripts/sync-production-navigation.ts',
      'Backend/seeds/menu.seed.ts',
      'Backend/seeds/menuAdmin.seed.ts',
      'Backend/seeds/seedReference.ts',
      'Backend/seeds/subMenu.seed.ts',
      'Backend/seeds/subMenuAdmin.seed.ts',
      'Backend/seeds/tab.seed.ts',
      'Backend/seeds/tabAdmin.seed.ts',
    ]) {
      expect(packageCommand).toContain(source);
    }
    expect(packageCommand).toContain('release.sha');
    expect(packageCommand).toContain('sha256sum');
    expect(packageCommand).not.toMatch(
      /(?:^|\s)(?:\.env|node_modules|uploads)(?:\s|$)/m,
    );

    expect(deployScript).toContain('sha256sum -c -');
    expect(deployScript).toContain(
      'Navigation source SHA does not match the frontend release.',
    );
    expect(deployScript).toContain(
      'Navigation package verified: release=$target_tag',
    );
  });

  it('uploads the package from the release checkout before deployment', () => {
    expect(stepIndex('Checkout repo')).toBeLessThan(
      stepIndex('Prepare navigation sync package'),
    );
    expect(stepIndex('Prepare navigation sync package')).toBeLessThan(
      stepIndex('Upload navigation sync package'),
    );
    expect(stepIndex('Upload navigation sync package')).toBeLessThan(
      stepIndex('Deploy backend and frontend'),
    );

    const upload = steps[stepIndex('Upload navigation sync package')];
    expect(upload.uses).toBe('appleboy/scp-action@v1');
    expect(String(upload.with?.source)).toContain(
      'steps.navigation-package.outputs.archive_path',
    );
  });

  it('synchronizes navigation after Compose validation and before frontend activation', () => {
    const deployStep = steps[stepIndex('Deploy backend and frontend')];
    const script = String(deployStep.with?.script ?? '');
    const configIndex = script.indexOf('docker compose config --images');
    const lockIndex = script.indexOf('.selanga-navigation.lock');
    const syncIndex = script.indexOf(
      'backEnd /app/node_modules/.bin/ts-node --transpile-only',
    );
    const failureIndex = script.indexOf(
      'Navigation synchronization failed for release=$target_tag.',
    );
    const activationIndex = script.indexOf(
      'echo "Deploy immutable frontend image',
    );

    expect(configIndex).toBeGreaterThanOrEqual(0);
    expect(lockIndex).toBeGreaterThan(configIndex);
    expect(syncIndex).toBeGreaterThan(lockIndex);
    expect(failureIndex).toBeGreaterThan(syncIndex);
    expect(activationIndex).toBeGreaterThan(failureIndex);

    const failureBlock = script.slice(syncIndex, activationIndex);
    expect(failureBlock).toContain('exit 1');
    expect(failureBlock).toContain(
      'Frontend activation was skipped; the navigation transaction was not committed.',
    );
    expect(failureBlock).not.toContain('abort_release');
  });

  it('keeps push/manual deployment enabled, serialized, and free of failure bypasses', () => {
    expect(workflow.on.push.branches).toContain('master');
    expect(workflow.on.workflow_dispatch).toBeDefined();
    expect(workflow.concurrency).toEqual({
      group: 'selanga-frontend-production',
      'cancel-in-progress': false,
    });
    expect(workflow.jobs.deploy['continue-on-error']).not.toBe(true);

    const deployStep = steps[stepIndex('Deploy backend and frontend')];
    const script = String(deployStep.with?.script ?? '');
    expect(script).not.toContain('|| true');
    expect(script).toContain(
      'Frontend rollback does not revert navigation already synchronized',
    );
    expect(script).toContain('/tmp/selanga-navigation.*');
  });

  it('uses the same navigation lock and release SHA for manual backend deploys', () => {
    expect(backendDeploy).toContain('$base/.selanga-navigation.lock');
    expect(backendDeploy).toContain('flock -n 8');
    expect(backendDeploy).toContain('NAVIGATION_RELEASE_SHA="$revision"');
    expect(backendDeploy).toContain('scripts/sync-production-navigation.ts');
  });

  it('ships the matching backend before frontend activation and preserves production data', () => {
    expect(stepIndex('Build and push backend image')).toBeLessThan(
      stepIndex('Deploy backend and frontend'),
    );
    const script = String(steps[stepIndex('Deploy backend and frontend')].with?.script ?? '');
    expect(script.indexOf('bash "$navigation_workspace/scripts/deploy-backend-production.sh"'))
      .toBeLessThan(script.indexOf('echo "Deploy immutable frontend image'));
    expect(backendDeploy.indexOf('pg_dump -U postgres'))
      .toBeLessThan(backendDeploy.indexOf('npx prisma migrate deploy'));
    expect(backendDeploy.indexOf('tar -tzf'))
      .toBeLessThan(backendDeploy.indexOf('npx prisma migrate deploy'));
    expect(backendDeploy).toContain('Required persistent writable mount missing');
    expect(backendDeploy).toContain('Production environment differs');
    expect(backendDeploy).not.toMatch(/migrate reset|db push|down --volumes|down -v/);
    expect(backendDeploy).not.toMatch(/prisma db seed|prisma\/seed|migrate-ppdb-files|migrate-settings-secrets/);
    expect(backendDeploy).toContain("'--project-directory', str(pathlib.Path.cwd())");
    const packageCommand = steps[stepIndex('Prepare navigation sync package')].run ?? '';
    expect(packageCommand).toContain('archive_path=$(basename "$archive")');
    expect(packageCommand).toContain('cp scripts/deploy-backend-production.sh');
  });
});
