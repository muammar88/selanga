import * as fs from 'node:fs';
import * as path from 'node:path';

const yaml = require('js-yaml') as {
  load(value: string): Record<string, any>;
};

describe('Issue 074 deployment configuration', () => {
  const root = path.resolve(process.cwd(), '..');
  const compose = yaml.load(
    fs.readFileSync(path.join(root, 'docker-compose.yml'), 'utf8'),
  );
  const builderDockerfile = fs.readFileSync(
    path.join(root, 'Flutter_builder', 'Dockerfile'),
    'utf8',
  );
  const apiDockerfile = fs.readFileSync(
    path.join(root, 'Backend', 'Dockerfile'),
    'utf8',
  );
  const gradleProperties = fs.readFileSync(
    path.join(root, 'Mobile', 'android', 'gradle.properties'),
    'utf8',
  );
  const builderEnvironmentExample = fs.readFileSync(
    path.join(root, 'Flutter_builder', '.env.example'),
    'utf8',
  );

  const memoryInMiB = (value: string) => {
    const match = value.match(/^(\d+)([kmg])$/i);
    if (!match) throw new Error(`Invalid memory value: ${value}`);
    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    if (unit === 'k') return amount / 1024;
    if (unit === 'm') return amount;
    return amount * 1024;
  };

  it('defines a private, resource-limited builder without a public port or Docker socket', () => {
    const builder = compose.services.flutter_builder;
    expect(builder).toBeDefined();
    expect(builder.ports).toBeUndefined();
    expect(builder.privileged).not.toBe(true);
    expect(builder.security_opt).toContain('no-new-privileges:true');
    expect(builder.cap_drop).toContain('ALL');
    expect(builder.cpus).toBeDefined();
    expect(builder.mem_limit).toBeDefined();
    expect(builder.pids_limit).toBeDefined();
    expect(
      builder.environment.MOBILE_BUILD_INACTIVITY_TIMEOUT_MINUTES,
    ).toBe('${MOBILE_BUILD_INACTIVITY_TIMEOUT_MINUTES:-45}');
    expect(builder.stop_grace_period).toBe('2m');
    expect(builder.restart).toBe('unless-stopped');
    expect(builder.volumes).toContain(
      'private_build_data:/app/private-storage',
    );
    expect(JSON.stringify(builder.volumes)).not.toContain('docker.sock');
  });

  it('keeps the Gradle JVM budget inside the builder memory limit', () => {
    const builder = compose.services.flutter_builder;
    const memoryDefault = builder.mem_limit.match(/\:-([^}]+)\}$/)?.[1];
    expect(memoryDefault).toBeDefined();
    expect(builderEnvironmentExample).toMatch(
      new RegExp(`^FLUTTER_BUILDER_MEMORY=${memoryDefault}$`, 'm'),
    );
    expect(gradleProperties).toContain('-XX:+HeapDumpOnOutOfMemoryError');

    const heap = gradleProperties.match(/-Xmx(\d+[kmg])/i)?.[1];
    const metaspace = gradleProperties.match(
      /-XX:MaxMetaspaceSize=(\d+[kmg])/i,
    )?.[1];
    const codeCache = gradleProperties.match(
      /-XX:ReservedCodeCacheSize=(\d+[kmg])/i,
    )?.[1];
    expect(heap).toBeDefined();
    expect(metaspace).toBeDefined();
    expect(codeCache).toBeDefined();

    const containerMemory = memoryInMiB(memoryDefault!);
    const gradleBudget =
      memoryInMiB(heap!) + memoryInMiB(metaspace!) + memoryInMiB(codeCache!);
    expect(gradleBudget).toBeLessThanOrEqual(containerMemory - 1024);
  });

  it('keeps worker keystore secrets out of the API service', () => {
    const backendEnv = compose.services.backEnd.environment;
    expect(backendEnv.MOBILE_SOURCE_ROOT).toBe('/app/Mobile');
    expect(backendEnv.PRIVATE_STORAGE_ROOT).toBe('/app/private-storage');
    expect(backendEnv.SELANGA_SIGNING_IDENTITY).toBeDefined();
    expect(backendEnv.SELANGA_SIGNING_FINGERPRINT).toBeDefined();
    expect(backendEnv.SELANGA_ANDROID_KEYSTORE_PATH).toBeUndefined();
    expect(backendEnv.SELANGA_ANDROID_KEYSTORE_PASSWORD).toBeUndefined();
    expect(backendEnv.SELANGA_ANDROID_KEY_PASSWORD).toBeUndefined();
  });

  it('mounts only public signing metadata plus runtime secrets into builder', () => {
    const builderEnv = compose.services.flutter_builder.environment;
    expect(builderEnv.SELANGA_ANDROID_KEYSTORE_PATH).toBe(
      '/run/secrets/selanga_release_keystore',
    );
    expect(builderEnv.SELANGA_SIGNING_FINGERPRINT).toBeDefined();
    expect(compose.services.flutter_builder.secrets).toContain(
      'selanga_release_keystore',
    );
    expect(compose.secrets.selanga_release_keystore.file).toContain(
      'SELANGA_ANDROID_KEYSTORE_FILE',
    );
  });

  it('uses root build context and pinned Flutter/Android toolchain', () => {
    expect(compose.services.backEnd.build).toMatchObject({
      context: '.',
      dockerfile: 'Backend/Dockerfile',
    });
    expect(compose.services.flutter_builder.build).toMatchObject({
      context: '.',
      dockerfile: 'Flutter_builder/Dockerfile',
    });
    expect(builderDockerfile).toContain('FROM node:20.20-bookworm-slim');
    expect(builderDockerfile).toContain('ARG FLUTTER_VERSION=3.47.1');
    expect(builderDockerfile).toContain(
      'ARG FLUTTER_REVISION=6655482ec06e547f90abf8ae7590466f4415978d',
    );
    expect(builderDockerfile).toContain('ARG ANDROID_BUILD_TOOLS=36.0.0');
    expect(builderDockerfile).toContain(
      'ARG ANDROID_NDK_VERSION=28.2.13676358',
    );
    expect(builderDockerfile).toContain('ARG ANDROID_CMAKE_VERSION=3.22.1');
    // flutter_secure_storage requests API 34 even though the app compiles
    // against the newer Flutter default. It must be baked into the image
    // because the runtime user cannot install SDK packages into /opt.
    expect(builderDockerfile).toContain('"platforms;android-34"');
    expect(builderDockerfile).toContain(
      '"cmake;${ANDROID_CMAKE_VERSION}"',
    );
    expect(builderDockerfile).toContain('npm ci');
    expect(builderDockerfile).toContain('npx prisma generate');
    expect(builderDockerfile).toContain('npm run build');
    expect(builderDockerfile).toContain(
      'CMD ["node", "dist/mobile-build/worker"]',
    );
    expect(builderDockerfile).toContain('ENTRYPOINT ["/usr/bin/tini", "--"]');
    expect(builderDockerfile).not.toContain(
      'ARG SELANGA_ANDROID_KEYSTORE_PASSWORD',
    );
    expect(builderDockerfile).not.toContain('ARG SELANGA_ANDROID_KEY_PASSWORD');
  });

  it('bundles read-only Mobile source into API and excludes secrets from contexts', () => {
    expect(apiDockerfile).toContain('WORKDIR /app');
    expect(apiDockerfile).toContain('COPY Mobile /app/Mobile');
    expect(apiDockerfile).toContain('MOBILE_SOURCE_ROOT=/app/Mobile');
    expect(apiDockerfile).toContain(
      'PRIVATE_STORAGE_ROOT=/app/private-storage',
    );
    expect(apiDockerfile).not.toContain('ANDROID_HOME=/opt/android-sdk');
    expect(compose.services.backEnd.volumes).toContain(
      'backend_uploads:/app/uploads',
    );
    const rootIgnore = fs.readFileSync(
      path.join(root, '.dockerignore'),
      'utf8',
    );
    const builderIgnore = fs.readFileSync(
      path.join(root, 'Flutter_builder', 'Dockerfile.dockerignore'),
      'utf8',
    );
    for (const pattern of [
      '**/*.jks',
      '**/*.keystore',
      '**/.env',
      'Flutter_builder/secrets',
      'Mobile/android/local.properties',
    ]) {
      expect(rootIgnore).toContain(pattern);
    }
    expect(builderIgnore).toContain('**/*.jks');
    expect(builderIgnore).toContain('**/*.keystore');
    expect(builderIgnore).toContain('**/.env');
    expect(builderIgnore).toContain('Flutter_builder/secrets');
  });

  it('exports only the compiled worker and production dependencies, with Flutter installed by its runtime owner', () => {
    const runtime = builderDockerfile.split(
      'FROM node:20.20-bookworm-slim AS runtime',
    )[1];
    expect(runtime).toBeDefined();
    expect(runtime).toContain(
      'COPY --from=worker-build --chown=10001:10001 /app/dist ./dist',
    );
    expect(runtime).toContain(
      'COPY --from=worker-build --chown=10001:10001 /app/node_modules ./node_modules',
    );
    expect(runtime).not.toContain('npm ci');
    expect(runtime).not.toContain('COPY Backend/src');
    expect(runtime).not.toContain('chown -R');
    expect(runtime.indexOf('USER 10001:10001')).toBeLessThan(
      runtime.indexOf('RUN git clone'),
    );
    expect(runtime.indexOf('useradd --uid 10001')).toBeLessThan(
      runtime.indexOf('ENV HOME=/home/selanga'),
    );
  });

  it('generates the Prisma engine with OpenSSL installed before client generation', () => {
    const compile = builderDockerfile.split('FROM node:20.20-bookworm-slim AS runtime')[0];
    expect(compile.indexOf('ca-certificates openssl')).toBeGreaterThan(0);
    expect(compile.indexOf('ca-certificates openssl')).toBeLessThan(
      compile.indexOf('npx prisma generate'),
    );
  });

  it('requires a working Prisma database connection for builder health', () => {
    const check = compose.services.flutter_builder.healthcheck.test.join(' ');
    expect(check).toContain('pgrep');
    expect(check).toContain('new PrismaClient()');
    expect(check).toContain('$$connect()');
    expect(check).toContain('$$disconnect()');
    expect(check).toContain('process.exit(1)');
  });
});
