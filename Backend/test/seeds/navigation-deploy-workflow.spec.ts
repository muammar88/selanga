import { readFileSync } from 'fs';
import { resolve } from 'path';

type WorkflowStep = {
  name?: string;
  id?: string;
  run?: string;
  uses?: string;
  if?: string;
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
      'Backend/seeds/adminNavigationRetirement.ts',
      'scripts/production-preflight.sh',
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

  it('runs preflight from the verified release package before pulling images', () => {
    const script = String(steps[stepIndex('Deploy backend and frontend')].with?.script ?? '');
    const verification = script.indexOf('Navigation package verified: release=');
    const preflight = script.indexOf('bash "$navigation_workspace/scripts/production-preflight.sh"');
    const pull = script.indexOf('docker pull "$frontend_image"');
    expect(verification).toBeGreaterThanOrEqual(0);
    expect(preflight).toBeGreaterThan(verification);
    expect(pull).toBeGreaterThan(preflight);
    expect(script).not.toContain('bash "$compose_working_dir/scripts/production-preflight.sh"');
    expect(backendDeploy).toContain('bash "$script_directory/production-preflight.sh"');
    expect(backendDeploy).not.toContain('bash "$base/scripts/production-preflight.sh"');
    expect(backendDeploy.indexOf('script_directory=')).toBeLessThan(
      backendDeploy.indexOf('cd "$base"'),
    );
  });

  it('delegates the single navigation apply to backend deployment before frontend activation', () => {
    const deployStep = steps[stepIndex('Deploy backend and frontend')];
    const script = String(deployStep.with?.script ?? '');
    const configIndex = script.indexOf('docker compose config --images');
    const backendDeployIndex = script.indexOf(
      'bash "$navigation_workspace/scripts/deploy-backend-production.sh"',
    );
    const activationIndex = script.indexOf(
      'echo "Deploy immutable frontend image',
    );

    expect(configIndex).toBeGreaterThanOrEqual(0);
    expect(backendDeployIndex).toBeGreaterThanOrEqual(0);
    expect(configIndex).toBeGreaterThan(backendDeployIndex);
    expect(activationIndex).toBeGreaterThan(configIndex);
    expect(script).not.toContain(
      'backEnd node /app/dist-navigation/scripts/sync-production-navigation.js',
    );
    expect(script).not.toContain('.selanga-navigation.lock');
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
    expect(backendDeploy).toContain(
      'node /app/dist-navigation/scripts/sync-production-navigation.js',
    );
    expect(
      backendDeploy.split(
        'node /app/dist-navigation/scripts/sync-production-navigation.js',
      ).length - 1,
    ).toBe(1);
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

  it('verifies backend and builder rollback, including bootstrap shutdown', () => {
    expect(backendDeploy).not.toContain('|| true');
    expect(backendDeploy).toContain('BACKEND_ROLLBACK_VERIFIED');
    expect(backendDeploy).toContain('BUILDER_ROLLBACK_VERIFIED');
    expect(backendDeploy).toContain('builder_healthcheck "$old_builder_image_id"');
    expect(backendDeploy).toContain(
      'Bootstrap rollback must not leave a newly introduced builder alive',
    );
    expect(backendDeploy).toContain('ROLLBACK_FAILED: builder/worker');
  });
});

describe('conditional Flutter builder workflow', () => {
  const detection = workflow.jobs['detect-changes'];
  const builder = workflow.jobs['build-flutter-builder'];
  const filter = (detection.steps as WorkflowStep[]).find(
    (step) => step.id === 'filter',
  )!;
  const filters = yaml.load(String(filter.with?.filters));
  const matchesBuilder = require('picomatch')(filters.builder, { dot: true }) as (
    path: string,
  ) => boolean;

  // Evaluate the actual job expression with event/job fixtures. GitHub accepts
  // hyphenated job identifiers; bracket notation keeps that syntax valid in JS.
  function evaluate(
    condition: string,
    needs: Record<string, unknown>,
    inputs: Record<string, unknown> = {},
    cancelled = false,
  ): boolean {
    const expression = condition
      .replace(/^\$\{\{\s*|\s*\}\}$/g, '')
      .replace(/needs\.([\w-]+)/g, 'needs["$1"]');
    return Boolean(
      new Function('needs', 'inputs', 'cancelled', `return (${expression});`)(
        needs,
        inputs,
        () => cancelled,
      ),
    );
  }

  it('publishes detection before a conditional builder and waits for both jobs before deployment', () => {
    expect(filter.uses).toBe('dorny/paths-filter@v3');
    expect(filter.with?.base).toBe('master');
    expect(detection.outputs.builder_changed).toBe(
      '${{ steps.filter.outputs.builder }}',
    );
    expect(builder.needs).toBe('detect-changes');
    expect(workflow.jobs.deploy.needs).toEqual([
      'detect-changes',
      'build-flutter-builder',
    ]);
    expect(steps.some((step) => step.uses === 'dorny/paths-filter@v3')).toBe(false);
    expect(steps.some((step) => step.name === 'Build and push Flutter builder image')).toBe(false);
  });

  it('reclaims unused hosted-runner SDK space before building the Android image', () => {
    const builderSteps = builder.steps as WorkflowStep[];
    const preparation = builderSteps.findIndex(
      (step) => step.name === 'Prepare disk space for Android builder',
    );
    const build = builderSteps.findIndex(
      (step) => step.name === 'Build and push Flutter builder image',
    );
    expect(preparation).toBeGreaterThanOrEqual(0);
    expect(build).toBeGreaterThan(preparation);
    const command = builderSteps[preparation].run ?? '';
    expect(command).toContain('df -h /');
    expect(command).toContain('/usr/local/lib/android');
    expect(command).toContain('/usr/share/dotnet');
    expect(command).not.toMatch(/docker (?:system|volume|image) prune|ssh /);
  });

  it.each([
    ['Flutter_builder/Dockerfile', true],
    ['Flutter_builder/Dockerfile.dockerignore', true],
    ['Backend/src/mobile-build/worker.ts', true],
    ['Backend/package-lock.json', true],
    ['Backend/prisma/schema.prisma', true],
    ['Backend/tsconfig.build.json', true],
    ['Mobile/pubspec.yaml', true],
    ['Mobile/pubspec.lock', true],
    ['.dockerignore', true],
    ['.github/workflows/main.yml', true],
    ['Frontend/src/main.ts', false],
    ['Docs/Issues/078.md', false],
    // Mobile source is snapshotted by the API; the builder image copies only
    // pubspec manifests, so source-only edits do not rebuild the toolchain.
    ['Mobile/lib/main.dart', false],
  ])('rebuilds builder for %s only when it is an image dependency', (path, expected) => {
    expect(matchesBuilder(path)).toBe(expected);
  });

  it.each([
    ['true', false, true],
    ['false', false, false],
    ['false', true, true],
    ['true', true, true],
  ])('handles detected change=%s and force=%s', (changed, force, expected) => {
    expect(
      evaluate(
        builder.if,
        { 'detect-changes': { outputs: { builder_changed: changed } } },
        { force_builder: force },
      ),
    ).toBe(expected);
  });

  it.each([
    ['success', 'success', false, true],
    ['success', 'skipped', false, true],
    ['success', 'failure', false, false],
    ['success', 'cancelled', false, false],
    ['failure', 'skipped', false, false],
    ['success', 'success', true, false],
  ])('gates deploy on detection=%s, builder=%s, cancelled=%s', (detected, built, cancelled, expected) => {
    expect(
      evaluate(
        workflow.jobs.deploy.if,
        {
          'detect-changes': { result: detected },
          'build-flutter-builder': { result: built },
        },
        {},
        cancelled,
      ),
    ).toBe(expected);
  });

  it('passes detection and the explicit image repository to the remote release', () => {
    const script = String(steps[stepIndex('Deploy backend and frontend')].with?.script ?? '');
    expect(script).toContain(
      "builder_required='${{ needs.detect-changes.outputs.builder_changed }}'",
    );
    expect(script).toContain(
      'builder_image="${{ env.BUILDER_IMAGE_REPOSITORY }}:$target_tag"',
    );
    expect(script).toContain("builder_forced='${{ inputs.force_builder }}'");
    expect(script).not.toContain('steps.changes.outputs');
    expect(script).toContain('export SELANGA_BUILDER_REQUIRED=false');
  });
});
