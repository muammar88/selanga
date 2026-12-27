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

type WorkflowJob = {
  needs?: string | string[];
  if?: string;
  'runs-on'?: string;
  'continue-on-error'?: boolean;
  outputs?: Record<string, string>;
  steps: WorkflowStep[];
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
const jobs = workflow.jobs as Record<string, WorkflowJob>;

function stepsFor(jobId: string): WorkflowStep[] {
  expect(jobs[jobId]).toBeDefined();
  return jobs[jobId].steps;
}

function stepIndex(jobId: string, name: string): number {
  const index = stepsFor(jobId).findIndex((step) => step.name === name);
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
}

function stepFor(jobId: string, name: string): WorkflowStep {
  return stepsFor(jobId)[stepIndex(jobId, name)];
}

// Evaluate the actual YAML expressions with event/job fixtures. Bracket
// notation keeps GitHub's hyphenated job IDs valid in JavaScript.
function evaluate(
  condition: string | undefined,
  needs: Record<string, unknown>,
  inputs: Record<string, unknown> = {},
  cancelled = false,
): boolean {
  if (!condition) throw new Error('Expected a job condition');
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

describe('navigation deployment workflow', () => {
  it('packages only release navigation sources and verifies their SHA/checksum', () => {
    const packageStep = stepFor('deploy', 'Prepare navigation sync package');
    const deployStep = stepFor('deploy', 'Deploy backend and frontend');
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
    expect(stepIndex('deploy', 'Checkout repo')).toBeLessThan(
      stepIndex('deploy', 'Prepare navigation sync package'),
    );
    expect(stepIndex('deploy', 'Prepare navigation sync package')).toBeLessThan(
      stepIndex('deploy', 'Upload navigation sync package'),
    );
    expect(stepIndex('deploy', 'Upload navigation sync package')).toBeLessThan(
      stepIndex('deploy', 'Deploy backend and frontend'),
    );

    const upload = stepFor('deploy', 'Upload navigation sync package');
    expect(upload.uses).toBe('appleboy/scp-action@v1');
    expect(String(upload.with?.source)).toContain(
      'steps.navigation-package.outputs.archive_path',
    );
  });

  it('supports a configured deployment SSH port', () => {
    for (const stepName of [
      'Upload navigation sync package',
      'Deploy backend and frontend',
    ]) {
      const step = stepFor('deploy', stepName);
      expect(step.with?.port).toBe(
        '${{ secrets.SSH_PORT_DATABASE_MACHINE || 22 }}',
      );
    }
  });

  it('runs preflight from the verified release package before pulling images', () => {
    const script = String(
      stepFor('deploy', 'Deploy backend and frontend').with?.script ?? '',
    );
    const verification = script.indexOf(
      'Navigation package verified: release=',
    );
    const preflight = script.indexOf(
      'bash "$navigation_workspace/scripts/production-preflight.sh"',
    );
    const pull = script.indexOf('docker pull "$frontend_image"');
    expect(verification).toBeGreaterThanOrEqual(0);
    expect(preflight).toBeGreaterThan(verification);
    expect(pull).toBeGreaterThan(preflight);
    expect(script).not.toContain(
      'bash "$compose_working_dir/scripts/production-preflight.sh"',
    );
    expect(backendDeploy).toContain(
      'bash "$script_directory/production-preflight.sh"',
    );
    expect(backendDeploy).not.toContain(
      'bash "$base/scripts/production-preflight.sh"',
    );
    expect(backendDeploy.indexOf('script_directory=')).toBeLessThan(
      backendDeploy.indexOf('cd "$base"'),
    );
  });

  it('delegates the single navigation apply to backend deployment before frontend activation', () => {
    const deployStep = stepFor('deploy', 'Deploy backend and frontend');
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

    const deployStep = stepFor('deploy', 'Deploy backend and frontend');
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

  it('requires built images before frontend activation and preserves production data', () => {
    const script = String(
      stepFor('deploy', 'Deploy backend and frontend').with?.script ?? '',
    );
    expect(
      script.indexOf(
        'bash "$navigation_workspace/scripts/deploy-backend-production.sh"',
      ),
    ).toBeLessThan(script.indexOf('echo "Deploy immutable frontend image'));
    expect(backendDeploy.indexOf('pg_dump -U postgres')).toBeLessThan(
      backendDeploy.indexOf('npx prisma migrate deploy'),
    );
    expect(backendDeploy.indexOf('tar -tzf')).toBeLessThan(
      backendDeploy.indexOf('npx prisma migrate deploy'),
    );
    expect(backendDeploy).toContain(
      'Required persistent writable mount missing',
    );
    expect(backendDeploy).toContain('Production environment differs');
    expect(backendDeploy).not.toMatch(
      /migrate reset|db push|down --volumes|down -v/,
    );
    expect(backendDeploy).not.toMatch(
      /prisma db seed|prisma\/seed|migrate-ppdb-files|migrate-settings-secrets/,
    );
    expect(backendDeploy).toContain(
      "'--project-directory', str(pathlib.Path.cwd())",
    );
    const packageCommand =
      stepFor('deploy', 'Prepare navigation sync package').run ?? '';
    expect(packageCommand).toContain('archive_path=$(basename "$archive")');
    expect(packageCommand).toContain('cp scripts/deploy-backend-production.sh');
  });

  it('verifies backend and builder rollback, including bootstrap shutdown', () => {
    expect(backendDeploy).not.toContain('|| true');
    expect(backendDeploy).toContain('BACKEND_ROLLBACK_VERIFIED');
    expect(backendDeploy).toContain('BUILDER_ROLLBACK_VERIFIED');
    expect(backendDeploy).toContain(
      'builder_healthcheck "$old_builder_image_id"',
    );
    expect(backendDeploy).toContain(
      'Bootstrap rollback must not leave a newly introduced builder alive',
    );
    expect(backendDeploy).toContain('ROLLBACK_FAILED: builder/worker');
  });

  it('unmasks image-owned Apache config and verifies the same-origin API on release', () => {
    const script = String(
      stepFor('deploy', 'Deploy backend and frontend').with?.script ?? '',
    );

    expect(script).toContain('Clear frontend bind mounts');
    expect(script).toContain('volumes: !override []');
    expect(script).toContain(
      'Destination "/usr/local/apache2/conf/httpd.conf"',
    );
    expect(script).toContain('check_running_frontend');
    expect(script).toContain('^location: /api/?probe=084');
    expect(script).toContain(
      '/api/mobile/550e8400-e29b-41d4-a716-446655440000/profil',
    );
    expect(script).toContain('401 application/json');
    expect(script).toContain('/api/route-yang-tidak-ada-084');
    expect(script).toContain('404 application/json');
    expect(script).toContain(
      'Frontend health check failed: HTML or same-origin API proxy is unhealthy.',
    );
    expect(script).not.toMatch(/\[\[[ \t]/);
    expect(script).not.toContain('=~');
    expect(script).toContain(
      'case "$frontend_port" in\n  \'\'|*[!0-9]*)\n    echo "Could not determine the running frontend port." >&2',
    );
    expect(script).toContain(
      'previous_override_backup="$release_dir/frontend-override.previous.yml"',
    );
    expect(script).toContain(
      'cp -p "$release_override" "$previous_override_backup"',
    );
    expect(
      script.indexOf('cp -p "$release_override" "$previous_override_backup"'),
    ).toBeLessThan(script.indexOf('write_frontend_override "$frontend_image_id"'));
    expect(script).toContain('COMPOSE_FILES="$original_compose_file"');
    expect(script).toContain(
      'FRONTEND_OVERRIDE_BACKUP="$previous_override_backup"',
    );

    const rollbackScript = script.slice(
      script.indexOf('cat > "$rollback_script"'),
      script.indexOf('chmod 700 "$rollback_script"'),
    );
    expect(rollbackScript).toContain('check_restored_frontend');
    expect(rollbackScript).toContain('401 application/json');
    expect(rollbackScript).toContain('404 application/json');
    expect(rollbackScript).toContain(
      'cp "$FRONTEND_OVERRIDE_BACKUP" "${RELEASE_OVERRIDE}.tmp"',
    );
    expect(rollbackScript).toContain(
      'cmp -s "$FRONTEND_OVERRIDE_BACKUP" "$RELEASE_OVERRIDE"',
    );
    expect(rollbackScript).not.toContain(
      "printf 'services:\\n  frontEnd:\\n    image: %s\\n'",
    );
  });
});

describe('parallel image build workflow', () => {
  const detection = jobs['detect-changes'];
  const builder = jobs['build-flutter-builder'];
  const backend = jobs['build-backend'];
  const frontend = jobs['build-frontend'];
  const deploy = jobs.deploy;
  const filter = stepsFor('detect-changes').find(
    (step) => step.id === 'filter',
  )!;
  const filters = yaml.load(String(filter.with?.filters));
  const matchesBuilder = require('picomatch')(filters.builder, {
    dot: true,
  }) as (path: string) => boolean;

  it('runs builder, backend, and frontend independently after change detection', () => {
    expect(filter.uses).toBe('dorny/paths-filter@v3');
    expect(filter.with?.base).toBe('master');
    expect(detection.outputs.builder_changed).toBe(
      '${{ steps.filter.outputs.builder }}',
    );
    expect(builder).toBeDefined();
    expect(backend).toBeDefined();
    expect(frontend).toBeDefined();
    expect(builder.needs).toBe('detect-changes');
    expect(backend.needs).toBe('detect-changes');
    expect(frontend.needs).toBe('detect-changes');
    expect(deploy.needs).toEqual([
      'detect-changes',
      'build-flutter-builder',
      'build-backend',
      'build-frontend',
    ]);
    expect(
      Object.entries(jobs)
        .filter(([jobId]) => jobId !== 'detect-changes')
        .flatMap(([, job]) => job.steps)
        .some((step) => step.uses === 'dorny/paths-filter@v3'),
    ).toBe(false);
    for (const job of [builder, backend, frontend]) {
      expect(job['runs-on']).toBe('ubuntu-latest');
      expect(job['continue-on-error']).not.toBe(true);
    }
  });

  it.each([
    {
      jobId: 'build-flutter-builder',
      buildStep: 'Build and push Flutter builder image',
      expectedFragments: [
        '-f Flutter_builder/Dockerfile',
        '-t "$BUILDER_IMAGE_REPOSITORY:$GITHUB_SHA" .',
      ],
    },
    {
      jobId: 'build-backend',
      buildStep: 'Build and push backend image',
      expectedFragments: [
        '-f Backend/Dockerfile',
        '-t "muammar88/selanga-backend:$GITHUB_SHA" .',
      ],
    },
    {
      jobId: 'build-frontend',
      buildStep: 'Build and push frontend image',
      expectedFragments: [
        '-t "$FRONTEND_IMAGE_REPOSITORY:$GITHUB_SHA" ./Frontend',
      ],
    },
  ])(
    '$jobId checks out, authenticates, and pushes one revision-tagged image',
    ({ jobId, buildStep, expectedFragments }) => {
      const checkout = stepIndex(jobId, 'Checkout repo');
      const login = stepIndex(jobId, 'Login to DockerHub');
      const build = stepIndex(jobId, buildStep);
      expect(checkout).toBeLessThan(login);
      expect(login).toBeLessThan(build);

      const command = stepFor(jobId, buildStep).run ?? '';
      expect(command).toContain('set -euo pipefail');
      expect(command).toContain('BUILD_REVISION="$GITHUB_SHA"');
      expect(command).toContain('docker build');
      expect(command.match(/docker push/g)).toHaveLength(1);
      for (const fragment of expectedFragments) {
        expect(command).toContain(fragment);
      }
    },
  );

  it('reclaims unused hosted-runner SDK space only in the Android builder job', () => {
    expect(
      stepIndex(
        'build-flutter-builder',
        'Prepare disk space for Android builder',
      ),
    ).toBeLessThan(
      stepIndex(
        'build-flutter-builder',
        'Build and push Flutter builder image',
      ),
    );
    const command =
      stepFor('build-flutter-builder', 'Prepare disk space for Android builder')
        .run ?? '';
    expect(command).toContain('df -h /');
    expect(command).toContain('/usr/local/lib/android');
    expect(command).toContain('/usr/share/dotnet');
    expect(command).not.toMatch(/docker (?:system|volume|image) prune|ssh /);
    for (const jobId of ['build-backend', 'build-frontend', 'deploy']) {
      expect(
        stepsFor(jobId).some(
          (step) => step.name === 'Prepare disk space for Android builder',
        ),
      ).toBe(false);
    }
  });

  it('keeps deployment limited to packaging, transfer, and the serialized release', () => {
    const deploySteps = stepsFor('deploy');
    const deployCommands = deploySteps
      .flatMap((step) => [step.run ?? '', String(step.with?.script ?? '')])
      .join('\n');
    expect(deployCommands).not.toMatch(/docker buildx? build/);
    expect(deployCommands).not.toContain('docker push');
    expect(deployCommands).not.toContain('npm run build');
    expect(deploySteps.some((step) => step.name === 'Login to DockerHub')).toBe(
      false,
    );
    expect(stepIndex('deploy', 'Checkout repo')).toBeLessThan(
      stepIndex('deploy', 'Prepare navigation sync package'),
    );
    expect(
      deploySteps.some(
        (step) => step.name === 'Prepare navigation sync package',
      ),
    ).toBe(true);
    expect(
      deploySteps.some((step) => step.name === 'Deploy backend and frontend'),
    ).toBe(true);

    for (const jobId of [
      'build-flutter-builder',
      'build-backend',
      'build-frontend',
    ]) {
      const imageBuildStep = stepsFor(jobId).find((step) =>
        /^Build and push .+ image$/.test(step.name ?? ''),
      );
      expect(imageBuildStep).toBeDefined();
      expect(imageBuildStep?.run).toContain('docker push');
    }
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
  ])(
    'rebuilds builder for %s only when it is an image dependency',
    (path, expected) => {
      expect(matchesBuilder(path)).toBe(expected);
    },
  );

  it.each([
    ['true', false, true],
    ['false', false, false],
    ['false', true, true],
    ['true', true, true],
    ['', false, false],
    ['invalid', false, false],
    ['false', undefined, false],
  ])('handles detected change=%s and force=%s', (changed, force, expected) => {
    expect(
      evaluate(
        builder.if,
        { 'detect-changes': { outputs: { builder_changed: changed } } },
        force === undefined ? {} : { force_builder: force },
      ),
    ).toBe(expected);
  });

  it.each([
    {
      name: 'all required images succeeded',
      detected: 'success',
      changed: 'true',
      force: false,
      backend: 'success',
      frontend: 'success',
      builder: 'success',
      cancelled: false,
      expected: true,
    },
    {
      name: 'optional builder was legitimately skipped',
      detected: 'success',
      changed: 'false',
      force: undefined,
      backend: 'success',
      frontend: 'success',
      builder: 'skipped',
      cancelled: false,
      expected: true,
    },
    {
      name: 'forced builder succeeded',
      detected: 'success',
      changed: 'false',
      force: true,
      backend: 'success',
      frontend: 'success',
      builder: 'success',
      cancelled: false,
      expected: true,
    },
    {
      name: 'required builder failed',
      detected: 'success',
      changed: 'true',
      force: false,
      backend: 'success',
      frontend: 'success',
      builder: 'failure',
      cancelled: false,
      expected: false,
    },
    {
      name: 'forced builder failed',
      detected: 'success',
      changed: 'false',
      force: true,
      backend: 'success',
      frontend: 'success',
      builder: 'failure',
      cancelled: false,
      expected: false,
    },
    {
      name: 'required builder was skipped',
      detected: 'success',
      changed: 'true',
      force: false,
      backend: 'success',
      frontend: 'success',
      builder: 'skipped',
      cancelled: false,
      expected: false,
    },
    {
      name: 'forced builder was skipped',
      detected: 'success',
      changed: 'false',
      force: true,
      backend: 'success',
      frontend: 'success',
      builder: 'skipped',
      cancelled: false,
      expected: false,
    },
    {
      name: 'backend failed',
      detected: 'success',
      changed: 'true',
      force: false,
      backend: 'failure',
      frontend: 'success',
      builder: 'success',
      cancelled: false,
      expected: false,
    },
    {
      name: 'frontend failed',
      detected: 'success',
      changed: 'true',
      force: false,
      backend: 'success',
      frontend: 'failure',
      builder: 'success',
      cancelled: false,
      expected: false,
    },
    {
      name: 'change detection failed',
      detected: 'failure',
      changed: '',
      force: false,
      backend: 'skipped',
      frontend: 'skipped',
      builder: 'skipped',
      cancelled: false,
      expected: false,
    },
    {
      name: 'builder output was empty',
      detected: 'success',
      changed: '',
      force: false,
      backend: 'success',
      frontend: 'success',
      builder: 'skipped',
      cancelled: false,
      expected: false,
    },
    {
      name: 'backend was skipped',
      detected: 'success',
      changed: 'false',
      force: false,
      backend: 'skipped',
      frontend: 'success',
      builder: 'skipped',
      cancelled: false,
      expected: false,
    },
    {
      name: 'frontend was skipped',
      detected: 'success',
      changed: 'false',
      force: false,
      backend: 'success',
      frontend: 'skipped',
      builder: 'skipped',
      cancelled: false,
      expected: false,
    },
    {
      name: 'builder was cancelled',
      detected: 'success',
      changed: 'true',
      force: false,
      backend: 'success',
      frontend: 'success',
      builder: 'cancelled',
      cancelled: false,
      expected: false,
    },
    {
      name: 'the run was cancelled',
      detected: 'success',
      changed: 'true',
      force: false,
      backend: 'success',
      frontend: 'success',
      builder: 'success',
      cancelled: true,
      expected: false,
    },
  ])(
    'gates deploy when $name',
    ({
      detected,
      changed,
      force,
      backend: backendResult,
      frontend: frontendResult,
      builder: builderResult,
      cancelled,
      expected,
    }) => {
      const inputs =
        force === undefined ? {} : { force_builder: force as boolean };
      const outputs =
        changed === undefined ? {} : { builder_changed: changed as string };
      expect(
        evaluate(
          deploy.if,
          {
            'detect-changes': {
              result: detected,
              outputs,
            },
            'build-backend': { result: backendResult },
            'build-frontend': { result: frontendResult },
            'build-flutter-builder': { result: builderResult },
          },
          inputs,
          cancelled,
        ),
      ).toBe(expected);
    },
  );

  it('passes detection and the explicit image repository to the remote release', () => {
    const script = String(
      stepFor('deploy', 'Deploy backend and frontend').with?.script ?? '',
    );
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
