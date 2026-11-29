#!/usr/bin/env node
// Runs Issue 075/081 deletion tests against a disposable legacy schema.
require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { Client } = require('pg');

const backendRoot = path.resolve(__dirname, '..');
const migrationsRoot = path.join(backendRoot, 'prisma', 'migrations');
const targetMigration = '20261129130000_pegawai_jabatan_tenant_fk';

async function main() {
  const source = new URL(process.env.DATABASE_URL);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(source.hostname)) {
    throw new Error(
      'Tes PostgreSQL Issue 081 hanya dijalankan pada server lokal.',
    );
  }
  const name = `selanga_issue081_deletion_${Date.now()}_${process.pid}`;
  if (!/^selanga_issue081_deletion_\d+_\d+$/.test(name)) {
    throw new Error('Nama database tes tidak aman.');
  }
  const maintenanceUrl = new URL(source);
  maintenanceUrl.pathname = '/postgres';
  const targetUrl = new URL(source);
  targetUrl.pathname = `/${name}`;
  const maintenance = new Client({
    connectionString: maintenanceUrl.toString(),
  });
  await maintenance.connect();
  let created = false;
  try {
    const legacyClientPath = generateLegacyClient();
    await maintenance.query(`CREATE DATABASE "${name}"`);
    created = true;
    const client = new Client({ connectionString: targetUrl.toString() });
    await client.connect();
    try {
      for (const migration of legacyMigrations()) {
        await client.query(fs.readFileSync(migration, 'utf8'));
      }
    } finally {
      await client.end();
    }

    const result = spawnSync(
      process.execPath,
      [
        'node_modules/jest/bin/jest.js',
        '--runInBand',
        '--runTestsByPath',
        'src/administrator/sekolah/school-deletion.postgres.spec.ts',
        ...process.argv.slice(2),
      ],
      {
        cwd: backendRoot,
        env: {
          ...process.env,
          NODE_ENV: 'test',
          SCHOOL_DELETION_TEST_DATABASE_URL: targetUrl.toString(),
          SCHOOL_DELETION_TEST_PRISMA_CLIENT: legacyClientPath,
        },
        stdio: 'inherit',
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) process.exitCode = result.status || 1;
  } finally {
    if (created) {
      await maintenance
        .query(`DROP DATABASE "${name}" WITH (FORCE)`)
        .catch(() => undefined);
    }
    await maintenance.end();
  }
}

function generateLegacyClient() {
  const tempDirectory = path.join(backendRoot, '.temp');
  fs.mkdirSync(tempDirectory, { recursive: true });
  const schemaPath = path.join(tempDirectory, 'issue081-legacy.prisma');
  const schema = fs
    .readFileSync(path.join(backendRoot, 'prisma', 'schema.prisma'), 'utf8')
    .replace(
      /generator client \{[^}]+\}/,
      [
        'generator client {',
        '  provider = "prisma-client-js"',
        '  output = "../node_modules/.prisma/client-081-legacy"',
        '}',
      ].join('\n'),
    )
    .replace(
      '  jabatanSekolah           JabatanSekolah       @relation(fields: [sekolah_id, jabatan_id], references: [sekolah_id, id], onDelete: Restrict, onUpdate: Restrict)',
      '  jabatanSekolah           JabatanSekolah       @relation(fields: [jabatan_id], references: [id])',
    )
    .replace(
      '  @@unique([sekolah_id, id], map: "JabatanSekolah_sekolah_id_id_key")\n',
      '',
    );
  fs.writeFileSync(schemaPath, schema);
  try {
    const generated = spawnSync(
      process.execPath,
      [
        'node_modules/prisma/build/index.js',
        'generate',
        '--schema',
        schemaPath,
      ],
      {
        cwd: backendRoot,
        env: process.env,
        encoding: 'utf8',
      },
    );
    if (generated.status !== 0) {
      throw new Error(
        `Client legacy gagal dibuat: ${(generated.stderr || generated.stdout).slice(-1_000)}`,
      );
    }
    return path.join(
      backendRoot,
      'node_modules',
      '.prisma',
      'client-081-legacy',
    );
  } finally {
    fs.rmSync(schemaPath, { force: true });
  }
}

function legacyMigrations() {
  return fs
    .readdirSync(migrationsRoot, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        entry.name !== targetMigration &&
        entry.name !== 'migration_lock.toml',
    )
    .map((entry) => path.join(migrationsRoot, entry.name, 'migration.sql'))
    .sort();
}

main().catch((error) => {
  console.error(
    `Issue 081 PostgreSQL tests failed: ${error?.message || error?.code || 'unknown'}`,
  );
  process.exitCode = 1;
});
