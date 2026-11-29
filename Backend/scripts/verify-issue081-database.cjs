#!/usr/bin/env node
// Issue 081 verifier: creates only uniquely named local test databases.
require('dotenv').config();
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');
const { Client } = require('pg');

const backendRoot = path.resolve(__dirname, '..');
const migrationsRoot = path.join(backendRoot, 'prisma', 'migrations');
const targetMigration = '20261129130000_pegawai_jabatan_tenant_fk';

async function main() {
  const source = new URL(process.env.DATABASE_URL);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(source.hostname)) {
    throw new Error(
      'Verifikasi Issue 081 hanya dijalankan pada PostgreSQL lokal.',
    );
  }
  const suffix = `${Date.now()}_${process.pid}`;
  const names = {
    clean: `selanga_issue081_clean_${suffix}`,
    legacy: `selanga_issue081_legacy_${suffix}`,
  };
  const maintenanceUrl = new URL(source);
  maintenanceUrl.pathname = '/postgres';
  maintenanceUrl.searchParams.set('connect_timeout', '5');
  const maintenance = new Client({
    connectionString: maintenanceUrl.toString(),
  });
  await maintenance.connect();
  const created = [];
  try {
    for (const name of Object.values(names)) {
      assertTestDatabaseName(name);
      await maintenance.query(`CREATE DATABASE "${name}"`);
      created.push(name);
    }

    const cleanUrl = databaseUrl(source, names.clean);
    const legacyUrl = databaseUrl(source, names.legacy);
    const deploy = spawnSync(
      process.execPath,
      ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
      {
        cwd: backendRoot,
        env: { ...process.env, DATABASE_URL: cleanUrl },
        encoding: 'utf8',
      },
    );
    if (deploy.status !== 0) {
      throw new Error(
        `migrate deploy gagal pada database bersih: ${safeTail(deploy.stderr || deploy.stdout)}`,
      );
    }

    const clean = await verifyCompositeForeignKey(cleanUrl);
    const legacy = await verifyDirtyMigrationRejected(legacyUrl);
    process.stdout.write(`${JSON.stringify({ clean, legacy }, null, 2)}\n`);
  } finally {
    for (const name of created) {
      assertTestDatabaseName(name);
      await maintenance
        .query(`DROP DATABASE "${name}" WITH (FORCE)`)
        .catch(() => undefined);
    }
    await maintenance.end();
  }
}

async function verifyCompositeForeignKey(connectionString) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const constraint = await client.query(`
      SELECT conname, pg_get_constraintdef(oid) AS definition
      FROM pg_constraint
      WHERE conrelid = '"Pegawai"'::regclass
        AND conname = 'Pegawai_sekolah_id_jabatan_id_fkey'
    `);
    if (constraint.rowCount !== 1) {
      throw new Error('FK komposit tidak ditemukan setelah migration.');
    }

    const schoolA = await createSchool(client, 'A');
    const schoolB = await createSchool(client, 'B');
    const roleA = await createRole(client, schoolA, 'Guru A');
    const roleB = await createRole(client, schoolB, 'Guru B');
    const employeeA = await createEmployee(client, schoolA, roleA);

    await expectDatabaseFailure(
      () => createEmployee(client, schoolB, roleA, 'cross'),
      '23503',
      'FK komposit menerima relasi lintas sekolah.',
    );
    await expectDatabaseFailure(
      () =>
        client.query(`DELETE FROM "JabatanSekolah" WHERE "id" = $1`, [roleA]),
      '23503',
      'FK komposit tidak mempertahankan RESTRICT.',
    );
    await client.query(`DELETE FROM "Pegawai" WHERE "id" = $1`, [employeeA]);
    await client.query(`DELETE FROM "JabatanSekolah" WHERE "id" = $1`, [roleA]);
    await client.query(`DELETE FROM "JabatanSekolah" WHERE "id" = $1`, [roleB]);

    const uniqueIndex = await client.query(`
      SELECT 1
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'JabatanSekolah'
        AND indexname = 'JabatanSekolah_sekolah_id_id_key'
    `);
    return {
      constraint: constraint.rows[0],
      crossTenantWrite: 'REJECTED_BY_23503',
      deleteRestrict: 'REJECTED_BY_23503',
      tenantUniqueIndex: uniqueIndex.rowCount === 1,
    };
  } finally {
    await client.end();
  }
}

async function verifyDirtyMigrationRejected(connectionString) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    for (const migration of legacyMigrations()) {
      const sql = fs.readFileSync(migration, 'utf8');
      await client.query(sql);
    }

    const schoolA = await createSchool(client, 'Legacy A');
    const schoolB = await createSchool(client, 'Legacy B');
    const roleA = await createRole(client, schoolA, 'Guru Legacy A');
    const roleB = await createRole(client, schoolB, 'Guru Legacy B');
    const employee = await createEmployee(
      client,
      schoolB,
      roleA,
      'legacy-cross',
    );

    const migrationSql = fs.readFileSync(
      path.join(migrationsRoot, targetMigration, 'migration.sql'),
      'utf8',
    );
    await client.query('BEGIN');
    let rejected = false;
    try {
      await client.query(migrationSql);
    } catch (error) {
      rejected =
        error.code === 'P0001' &&
        String(error.message).includes(
          'ISSUE081_CROSS_TENANT_JABATAN_REFERENCE',
        );
    } finally {
      await client.query('ROLLBACK');
    }
    if (!rejected) {
      throw new Error(
        'Migration pada data mismatch tidak menolak dengan diagnostik Issue 081.',
      );
    }

    const fk = await client.query(`
      SELECT conname
      FROM pg_constraint
      WHERE conrelid = '"Pegawai"'::regclass
        AND contype = 'f'
        AND conname IN (
          'Pegawai_jabatan_id_fkey',
          'Pegawai_sekolah_id_jabatan_id_fkey'
        )
      ORDER BY conname
    `);
    const mismatch = await client.query(`
      SELECT COUNT(*)::int AS count
      FROM "Pegawai" p
      JOIN "JabatanSekolah" j ON j."id" = p."jabatan_id"
      WHERE p."sekolah_id" <> j."sekolah_id"
    `);
    const remediation = await verifyRemediationTool(client, connectionString, {
      schoolId: schoolB,
      oldJabatanId: roleA,
      newJabatanId: roleB,
      pegawaiId: employee,
    });
    return {
      migrationErrorCode: 'ISSUE081_CROSS_TENANT_JABATAN_REFERENCE',
      oldForeignKeyRetained: fk.rows.some(
        (row) => row.conname === 'Pegawai_jabatan_id_fkey',
      ),
      compositeForeignKeyAbsent: !fk.rows.some(
        (row) => row.conname === 'Pegawai_sekolah_id_jabatan_id_fkey',
      ),
      mismatchStillIntact: mismatch.rows[0].count,
      remediation,
    };
  } finally {
    await client.end();
  }
}

async function verifyRemediationTool(client, connectionString, fixture) {
  const databaseName = new URL(connectionString).pathname.slice(1);
  const admin = await client.query(`
    INSERT INTO "Admin" (
      "fullname", "username", "password", "created_at", "updated_at"
    )
    VALUES (
      'Admin Issue 081',
      'issue081-admin',
      'not-used',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    RETURNING "id"
  `);
  const jobId = crypto.randomUUID();
  await client.query(
    `
      INSERT INTO "SchoolDeletionJob" (
        "id", "school_id", "school_uuid", "school_name_snapshot",
        "actor_admin_id", "actor_name_snapshot", "status", "phase",
        "updated_at"
      )
      SELECT $1, s."id", s."uuid", s."name", $2, 'Admin Issue 081',
             'RETRY', 'DELETING_DATABASE', CURRENT_TIMESTAMP
      FROM "Sekolah" s
      WHERE s."id" = $3
    `,
    [jobId, admin.rows[0].id, (await client.query('SELECT sekolah_id FROM "JabatanSekolah" WHERE id=$1', [fixture.oldJabatanId])).rows[0].sekolah_id],
  );

  const temp = fs.mkdtempSync(
    path.join(os.tmpdir(), 'selanga-issue081-remediation-'),
  );
  const mappingPath = path.join(temp, 'mapping.json');
  const backupPath = path.join(temp, 'backup.manifest');
  const releasePath = path.join(temp, 'verified-release.json');
  const revision = 'a'.repeat(40);
  fs.writeFileSync(
    mappingPath,
    JSON.stringify({
      database: databaseName,
      jobId,
      items: [
        {
          pegawaiId: fixture.pegawaiId,
          schoolId: fixture.schoolId,
          oldJabatanId: fixture.oldJabatanId,
          newJabatanId: fixture.newJabatanId,
          reason: 'Kandidat pengganti fixture milik sekolah pegawai.',
        },
      ],
    }),
  );
  fs.writeFileSync(backupPath, 'fixture backup manifest');
  const applyArguments = [
    '--mapping',
    mappingPath,
    '--expected-database',
    databaseName,
    '--apply',
    '--confirm-database',
    databaseName,
    '--confirm-job',
    jobId,
    '--confirm-backup',
    backupPath,
    '--confirm-approval',
    'ISSUE081_FIX_APPROVED',
    '--release-file', releasePath,
    '--expected-release', revision,
  ];

  try {
    const lock = await client.query(
      `SELECT pg_try_advisory_lock(hashtext($1), hashtext($2)) AS acquired`,
      ['selanga-school-deletion-v1', jobId],
    );
    if (!lock.rows[0]?.acquired) {
      throw new Error('Lock verifier tidak dapat diperoleh.');
    }
    const blocked = runRemediation(connectionString, applyArguments);
    await client.query(
      `SELECT pg_advisory_unlock(hashtext($1), hashtext($2))`,
      ['selanga-school-deletion-v1', jobId],
    );
    if (blocked.status === 0) {
      throw new Error(
        'Apply berhasil meskipun execution lock sedang dipegang.',
      );
    }
    const unchanged = await client.query(
      `SELECT "jabatan_id" FROM "Pegawai" WHERE "id" = $1`,
      [fixture.pegawaiId],
    );
    if (unchanged.rows[0]?.jabatan_id !== fixture.oldJabatanId) {
      throw new Error('Apply mengubah data walau execution lock ditolak.');
    }

    const dryRun = runRemediation(connectionString, [
      '--mapping',
      mappingPath,
      '--expected-database',
      databaseName,
    ]);
    if (dryRun.status !== 0 || readJson(dryRun.stdout).mode !== 'dry-run') {
      throw new Error('Dry-run remediation alat tidak berhasil.');
    }
    const stillOld = await client.query(
      `SELECT "sekolah_id", "jabatan_id" FROM "Pegawai" WHERE "id" = $1`,
      [fixture.pegawaiId],
    );
    if (
      stillOld.rows[0]?.sekolah_id !== fixture.schoolId ||
      stillOld.rows[0]?.jabatan_id !== fixture.oldJabatanId
    ) {
      throw new Error('Dry-run remediation menulis data.');
    }

    let maintenance = startRemediation(connectionString, applyArguments);
    try {
      let paused = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        const current = await client.query('SELECT next_attempt_at FROM "SchoolDeletionJob" WHERE id=$1', [jobId]);
        if (current.rows[0]?.next_attempt_at.getUTCFullYear() === 9999) { paused = true; break; }
        if (maintenance.child.exitCode !== null) throw new Error('Maintenance exited before holding: ' + safeTail(maintenance.output.stderr));
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (!paused) throw new Error('Durable maintenance pause was not set');
      fs.writeFileSync(releasePath, JSON.stringify({ action: 'resume', jobId, revision: 'b'.repeat(40) }));
      const rejectedRelease = await maintenance.done;
      if (rejectedRelease.status === 0) throw new Error('Wrong release receipt was accepted');
      const persisted = await client.query('SELECT next_attempt_at FROM "SchoolDeletionJob" WHERE id=$1', [jobId]);
      if (persisted.rows[0]?.next_attempt_at.getUTCFullYear() !== 9999) {
        throw new Error('Maintenance failure removed durable pause');
      }
      const fixedEmployee = await client.query('SELECT updated_at FROM "Pegawai" WHERE id=$1', [fixture.pegawaiId]);
      fs.unlinkSync(releasePath);
      maintenance = startRemediation(connectionString, applyArguments);
      for (let attempt = 0; attempt < 100; attempt++) {
        if (maintenance.output.stderr.includes('MAINTENANCE_HELD')) break;
        if (maintenance.child.exitCode !== null) throw new Error('Maintenance recovery failed: ' + safeTail(maintenance.output.stderr));
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (!maintenance.output.stderr.includes('MAINTENANCE_HELD')) throw new Error('Maintenance recovery did not acquire lock');
      const recoveredEmployee = await client.query('SELECT updated_at FROM "Pegawai" WHERE id=$1', [fixture.pegawaiId]);
      if (fixedEmployee.rows[0].updated_at.getTime() !== recoveredEmployee.rows[0].updated_at.getTime()) {
        throw new Error('Maintenance recovery rewrote the already-correct employee');
      }
      const held = await client.query('SELECT pg_try_advisory_lock(hashtext($1), hashtext($2)) AS acquired',
        ['selanga-school-deletion-v1', jobId]);
      if (held.rows[0].acquired) {
        await client.query('SELECT pg_advisory_unlock(hashtext($1), hashtext($2))', ['selanga-school-deletion-v1', jobId]);
        throw new Error('Execution lock released before migration/deploy receipt');
      }
      // The operator migrates only after correction while maintenance still owns
      // the lock; the receipt is deliberately written last.
      await client.query(fs.readFileSync(path.join(migrationsRoot, targetMigration, 'migration.sql'), 'utf8'));
      await client.query('CREATE TABLE "_prisma_migrations" (migration_name text, finished_at timestamptz, rolled_back_at timestamptz)');
      await client.query('INSERT INTO "_prisma_migrations" VALUES ($1,CURRENT_TIMESTAMP,NULL)', [targetMigration]);
      fs.writeFileSync(releasePath, JSON.stringify({ action: 'resume', jobId, revision }));
    } catch (error) {
      maintenance.child.kill();
      await maintenance.done;
      throw error;
    }
    const applied = await maintenance.done;
    const appliedReport = readJson(applied.stdout);
    if (
      applied.status !== 0 ||
      appliedReport.mode !== 'applied' ||
      appliedReport.postApplyMismatchCount !== 0
    ) {
      throw new Error(`Apply remediation gagal: ${safeTail(applied.stderr)}`);
    }
    const rerun = runRemediation(connectionString, applyArguments);
    const rerunReport = readJson(rerun.stdout);
    if (rerun.status !== 0 || rerunReport.mode !== 'already-fixed') {
      throw new Error('Apply kedua tidak menjadi ALREADY_FIXED.');
    }
    const corrected = await client.query(
      `
        SELECT p."sekolah_id", p."jabatan_id", j."sekolah_id" AS jabatan_school_id
        FROM "Pegawai" p
        JOIN "JabatanSekolah" j ON j."id" = p."jabatan_id"
        WHERE p."id" = $1
      `,
      [fixture.pegawaiId],
    );
    const job = await client.query(
      `SELECT "status", "phase" FROM "SchoolDeletionJob" WHERE "id" = $1`,
      [jobId],
    );
    return {
      executionLockBlockedApply: true,
      executionLockHeldUntilVerifiedRelease: true,
      durablePauseBeforeMigration: true,
      wrongReceiptRejectedAndPauseRetained: true,
      maintenanceRecoveredWithoutRewritingEmployee: true,
      dryRunWroteData: false,
      firstApply: appliedReport.mode,
      secondApply: rerunReport.mode,
      employeeSchoolPreserved:
        corrected.rows[0]?.sekolah_id === corrected.rows[0]?.jabatan_school_id,
      jobStatusPreserved:
        job.rows[0]?.status === 'RETRY' &&
        job.rows[0]?.phase === 'DELETING_DATABASE',
    };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

function startRemediation(connectionString, argumentsList) {
  const child = spawn(process.execPath, [path.join('scripts', 'remediate-issue081-jabatan-relations.cjs'), ...argumentsList], {
    cwd: backendRoot, env: { ...process.env, ISSUE081_DATABASE_URL: connectionString },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const output = { stdout: '', stderr: '' };
  child.stdout.on('data', (data) => { output.stdout += data; });
  child.stderr.on('data', (data) => { output.stderr += data; });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, ...output }));
  });
  return { child, output, done };
}

function runRemediation(connectionString, argumentsList) {
  return spawnSync(
    process.execPath,
    [
      path.join('scripts', 'remediate-issue081-jabatan-relations.cjs'),
      ...argumentsList,
    ],
    {
      cwd: backendRoot,
      env: {
        ...process.env,
        ISSUE081_DATABASE_URL: connectionString,
      },
      encoding: 'utf8',
      timeout: 30_000,
    },
  );
}

function readJson(value) {
  const text = String(value || '').trim();
  const start = text.indexOf('{');
  if (start < 0) throw new Error('Output JSON remediation tidak ditemukan.');
  return JSON.parse(text.slice(start));
}

async function createSchool(client, label) {
  const site = await client.query(
    `
      INSERT INTO "Site" ("name", "type", "created_at", "updated_at")
      VALUES ($1, 'sekolah', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING "id"
    `,
    [`Site Issue 081 ${label}`],
  );
  const school = await client.query(
    `
      INSERT INTO "Sekolah" (
        "uuid", "site_id", "name", "username", "password",
        "created_at", "updated_at"
      )
      VALUES ($1, $2, $3, $4, 'not-used', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING "id"
    `,
    [
      crypto.randomUUID(),
      site.rows[0].id,
      `Sekolah Issue 081 ${label}`,
      `issue081-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomUUID()}`,
    ],
  );
  return school.rows[0].id;
}

async function createRole(client, schoolId, name) {
  const result = await client.query(
    `
      INSERT INTO "JabatanSekolah" (
        "sekolah_id", "name", "created_at", "updated_at"
      )
      VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING "id"
    `,
    [schoolId, name],
  );
  return result.rows[0].id;
}

async function createEmployee(client, schoolId, jabatanId, label) {
  const result = await client.query(
    `
      INSERT INTO "Pegawai" (
        "uuid", "sekolah_id", "name", "jabatan_id", "gender",
        "status_pegawai", "status_aktif", "username", "password",
        "created_at", "updated_at"
      )
      VALUES (
        $1, $2, $3, $4, 'laki_laki',
        'honorer', 'aktif', $5, 'not-used',
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      RETURNING "id"
    `,
    [
      crypto.randomUUID(),
      schoolId,
      `Pegawai Issue 081 ${label}`,
      jabatanId,
      `pegawai-${label}-${crypto.randomUUID()}`,
    ],
  );
  return result.rows[0].id;
}

async function expectDatabaseFailure(operation, expectedCode, message) {
  let caught;
  try {
    await operation();
  } catch (error) {
    caught = error;
  }
  if (caught?.code !== expectedCode) throw new Error(message);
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

function databaseUrl(source, name) {
  const target = new URL(source);
  target.pathname = `/${name}`;
  return target.toString();
}

function assertTestDatabaseName(name) {
  if (!/^selanga_issue081_(clean|legacy)_\d+_\d+$/.test(name)) {
    throw new Error('Nama database verifikasi tidak aman.');
  }
}

function safeTail(value) {
  return String(value || '')
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, '[database-url]')
    .replace(/(password|token|secret)=[^\s]+/gi, '$1=****')
    .slice(-1_000);
}

main().catch((error) => {
  console.error(
    `Issue 081 database verification failed: ${error?.message || error?.code || 'unknown'}`,
  );
  process.exitCode = 1;
});
