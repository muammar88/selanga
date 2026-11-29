#!/usr/bin/env node
// Issue 081 remediation is read-only unless every apply guard is supplied.
require('dotenv').config();
const fs = require('node:fs');
const { Client } = require('pg');

const EXECUTION_LOCK_NAMESPACE = 'selanga-school-deletion-v1';
const TENANT_LOCK_NAMESPACE = 'selanga-school-tenant-write-v1';
const MAINTENANCE_PAUSE = '9999-12-31T00:00:00.000Z';
const MIGRATION = '20261129130000_pegawai_jabatan_tenant_fk';
const ACTIVE_JOB_STATUSES = new Set([
  'REQUESTED',
  'CANCELLING_BUILDS',
  'DELETING_DATABASE',
  'CLEANING_FILES',
  'RETRY',
]);

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const databaseUrl =
    process.env.ISSUE081_DATABASE_URL || process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('ISSUE081_DATABASE_URL atau DATABASE_URL wajib tersedia.');
  }

  const client = new Client({
    connectionString: databaseUrl,
    application_name: 'selanga-issue081-remediation',
  });
  await client.connect();
  let lockClient;
  try {
    const database = await currentDatabase(client);
    if (
      options.expectedDatabase &&
      database.database_name !== options.expectedDatabase
    ) {
      throw new Error(
        `Database sasaran berbeda: expected=${options.expectedDatabase} actual=${database.database_name}.`,
      );
    }

    const mapping = options.mappingPath
      ? readMapping(options.mappingPath, database.database_name)
      : null;
    const inventory = await inventoryMismatches(client);
    const plan = mapping ? await buildMappingPlan(client, mapping) : null;
    const report = {
      mode: options.apply ? 'apply' : 'dry-run',
      database: database.database_name,
      foreignKey: await inspectForeignKey(client),
      mismatchCount: inventory.length,
      inventory,
      mapping: plan,
    };

    if (!options.apply) {
      printJson(report);
      return;
    }

    validateApplyOptions(options, mapping, plan, inventory);
    const jobState = await client.query(
      'SELECT status, next_attempt_at FROM "SchoolDeletionJob" WHERE id = $1', [mapping.jobId],
    );
    const alreadyPaused = jobState.rows[0]?.next_attempt_at?.getUTCFullYear() === 9999;
    if (!plan.items.some((item) => item.status === 'FIX_READY') && !alreadyPaused) {
      report.mode = 'already-fixed';
      report.postApplyMismatchCount = inventory.length;
      printJson(report);
      return;
    }
    const backup = fs.statSync(options.confirmBackup);
    if (!backup.isFile() || backup.size === 0) {
      throw new Error('Backup manifest/path wajib menunjuk file non-kosong.');
    }

    lockClient = new Client({
      connectionString: databaseUrl,
      application_name: 'selanga-issue081-execution-lock',
    });
    await lockClient.connect();
    lockClient.on('error', () => {
      console.error('Maintenance connection lost; durable pause is retained. Do not resume before deployment verification.');
      process.exit(1);
    });
    await acquireExecutionLock(lockClient, mapping.jobId);
    await assertActiveJob(client, mapping.jobId);

    await applyPlan(client, mapping, plan);
    report.mode = 'applied';
    report.postApplyMismatchCount = (await inventoryMismatches(client)).length;
    console.error('MAINTENANCE_HELD: data corrected; deletion stays paused until an explicit verified-release receipt is supplied.');
    await waitForVerifiedRelease(client, options, mapping);
    report.maintenanceReleased = true;
    printJson(report);
  } finally {
    await lockClient?.end().catch(() => undefined);
    await client.end().catch(() => undefined);
  }
}

function parseArguments(argv) {
  const options = {
    apply: false,
    expectedDatabase: null,
    mappingPath: null,
    confirmDatabase: null,
    confirmBackup: null,
    confirmJob: null,
    confirmApproval: null,
    releaseFile: null,
    expectedRelease: null,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--apply') {
      options.apply = true;
      continue;
    }
    const key = {
      '--expected-database': 'expectedDatabase',
      '--mapping': 'mappingPath',
      '--confirm-database': 'confirmDatabase',
      '--confirm-backup': 'confirmBackup',
      '--confirm-job': 'confirmJob',
      '--confirm-approval': 'confirmApproval',
      '--release-file': 'releaseFile',
      '--expected-release': 'expectedRelease',
    }[argument];
    if (!key) throw new Error(`Argumen tidak dikenal: ${argument}`);
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Nilai untuk ${argument} wajib diisi.`);
    }
    options[key] = value;
    index += 1;
  }
  return options;
}

function readMapping(filename, databaseName) {
  const parsed = JSON.parse(fs.readFileSync(filename, 'utf8'));
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Mapping harus berupa object JSON.');
  }
  if (parsed.database !== databaseName) {
    throw new Error('Mapping.database tidak cocok dengan database sasaran.');
  }
  if (typeof parsed.jobId !== 'string' || !parsed.jobId.trim()) {
    throw new Error('Mapping.jobId wajib diisi.');
  }
  if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
    throw new Error('Mapping.items wajib berisi minimal satu koreksi.');
  }
  const seen = new Set();
  for (const item of parsed.items) {
    for (const field of [
      'pegawaiId',
      'schoolId',
      'oldJabatanId',
      'newJabatanId',
    ]) {
      if (!Number.isInteger(item?.[field]) || item[field] <= 0) {
        throw new Error(`Mapping item.${field} wajib berupa integer positif.`);
      }
    }
    if (typeof item.reason !== 'string' || !item.reason.trim()) {
      throw new Error('Mapping item.reason wajib menjelaskan dasar koreksi.');
    }
    if (seen.has(item.pegawaiId)) {
      throw new Error(
        `Mapping memiliki pegawaiId duplikat: ${item.pegawaiId}.`,
      );
    }
    seen.add(item.pegawaiId);
  }
  return parsed;
}

async function currentDatabase(client) {
  const result = await client.query(
    'SELECT current_database() AS database_name, current_user AS database_user',
  );
  return result.rows[0];
}

async function inspectForeignKey(client) {
  const result = await client.query(`
    SELECT c.conname,
           pg_get_constraintdef(c.oid) AS definition
    FROM pg_constraint c
    WHERE c.conrelid = '"Pegawai"'::regclass
      AND c.contype = 'f'
      AND (
        c.conname = 'Pegawai_jabatan_id_fkey'
        OR c.conname = 'Pegawai_sekolah_id_jabatan_id_fkey'
      )
    ORDER BY c.conname
  `);
  return result.rows;
}

async function inventoryMismatches(client) {
  const result = await client.query(`
    SELECT p."id" AS pegawai_id,
           p."sekolah_id" AS pegawai_sekolah_id,
           p."jabatan_id" AS jabatan_lama_id,
           j."sekolah_id" AS jabatan_sekolah_id,
           j."name" AS jabatan_lama_name
    FROM "Pegawai" p
    JOIN "JabatanSekolah" j ON j."id" = p."jabatan_id"
    WHERE p."sekolah_id" <> j."sekolah_id"
    ORDER BY p."sekolah_id", p."id"
  `);
  if (result.rows.length === 0) return [];

  const schoolIds = [
    ...new Set(result.rows.map((row) => row.pegawai_sekolah_id)),
  ];
  const candidates = await client.query(
    `
      SELECT "id", "sekolah_id", "name"
      FROM "JabatanSekolah"
      WHERE "sekolah_id" = ANY($1::int[])
      ORDER BY "sekolah_id", "id"
    `,
    [schoolIds],
  );
  const bySchool = new Map();
  for (const role of candidates.rows) {
    const roles = bySchool.get(role.sekolah_id) || [];
    roles.push(role);
    bySchool.set(role.sekolah_id, roles);
  }

  return result.rows.map((row) => {
    const normalizedOldName = normalizeRoleName(row.jabatan_lama_name);
    const matchingCandidates = normalizedOldName
      ? (bySchool.get(row.pegawai_sekolah_id) || []).filter(
          (candidate) =>
            normalizeRoleName(candidate.name) === normalizedOldName,
        )
      : [];
    return {
      pegawaiId: row.pegawai_id,
      schoolId: row.pegawai_sekolah_id,
      oldJabatanId: row.jabatan_lama_id,
      oldJabatanSchoolId: row.jabatan_sekolah_id,
      oldJabatanName: row.jabatan_lama_name,
      candidateCount: matchingCandidates.length,
      candidates: matchingCandidates.map((candidate) => ({
        id: candidate.id,
        schoolId: candidate.sekolah_id,
        name: candidate.name,
      })),
      status: matchingCandidates.length === 1 ? 'REVIEW_REQUIRED' : 'AMBIGUOUS',
    };
  });
}

async function buildMappingPlan(client, mapping) {
  const items = [];
  for (const item of mapping.items) {
    const current = await client.query(
      `
        SELECT p."id" AS pegawai_id,
               p."sekolah_id" AS pegawai_sekolah_id,
               p."jabatan_id" AS jabatan_id,
               old_role."sekolah_id" AS old_jabatan_school_id
        FROM "Pegawai" p
        JOIN "JabatanSekolah" old_role ON old_role."id" = p."jabatan_id"
        WHERE p."id" = $1
      `,
      [item.pegawaiId],
    );
    const target = await client.query(
      `
        SELECT "id", "sekolah_id", "name"
        FROM "JabatanSekolah"
        WHERE "id" = $1
      `,
      [item.newJabatanId],
    );
    const row = current.rows[0];
    const targetRole = target.rows[0];
    let status = 'FIX_READY';
    let detail = null;
    if (!row) {
      status = 'CONFLICT';
      detail = 'Pegawai tidak ditemukan.';
    } else if (row.pegawai_sekolah_id !== item.schoolId) {
      status = 'CONFLICT';
      detail = 'Pegawai/sekolah sumber tidak lagi sesuai mapping.';
    } else if (!targetRole || targetRole.sekolah_id !== item.schoolId) {
      status = 'TARGET_INVALID';
      detail = 'Jabatan pengganti bukan milik sekolah pegawai.';
    } else if (row.jabatan_id === item.newJabatanId) {
      status = 'ALREADY_FIXED';
    } else if (row.old_jabatan_school_id === row.pegawai_sekolah_id) {
      status = 'CONFLICT';
      detail = 'Pegawai/sekolah sumber tidak lagi sesuai mapping.';
    } else if (row.jabatan_id !== item.oldJabatanId) {
      status = 'STALE';
      detail = 'Jabatan lama berubah sejak mapping disiapkan.';
    }
    items.push({
      ...item,
      currentJabatanId: row?.jabatan_id ?? null,
      targetJabatan: targetRole
        ? {
            id: targetRole.id,
            schoolId: targetRole.sekolah_id,
            name: targetRole.name,
          }
        : null,
      status,
      detail,
    });
  }
  return { jobId: mapping.jobId, items };
}

function validateApplyOptions(options, mapping, plan, inventory) {
  if (!options.mappingPath || !mapping || !plan) {
    throw new Error('Apply memerlukan --mapping yang eksplisit.');
  }
  if (!options.confirmDatabase) {
    throw new Error('Apply memerlukan --confirm-database.');
  }
  if (options.confirmDatabase !== mapping.database) {
    throw new Error('--confirm-database tidak cocok dengan mapping.database.');
  }
  if (!options.confirmJob || options.confirmJob !== mapping.jobId) {
    throw new Error('--confirm-job wajib cocok dengan mapping.jobId.');
  }
  if (!options.confirmBackup) {
    throw new Error('Apply memerlukan --confirm-backup.');
  }
  if (options.confirmApproval !== 'ISSUE081_FIX_APPROVED') {
    throw new Error('Apply memerlukan otorisasi ISSUE081_FIX_APPROVED.');
  }
  if (!options.releaseFile || !/^[a-f0-9]{40}$/.test(options.expectedRelease || '')) {
    throw new Error('Apply memerlukan --release-file dan --expected-release (commit SHA lengkap).');
  }
  if (plan.items.some((item) => item.status === 'FIX_READY') && fs.existsSync(options.releaseFile)) {
    throw new Error('Release receipt harus belum ada sebelum koreksi pertama; gunakan path maintenance baru.');
  }
  const invalid = plan.items.filter(
    (item) => !['FIX_READY', 'ALREADY_FIXED'].includes(item.status),
  );
  if (invalid.length > 0) {
    throw new Error(
      `Mapping belum aman diterapkan: ${invalid
        .map((item) => `${item.pegawaiId}:${item.status}`)
        .join(', ')}.`,
    );
  }
  const mappedIds = new Set(plan.items.map((item) => item.pegawaiId));
  const uncovered = inventory
    .map((item) => item.pegawaiId)
    .filter((id) => !mappedIds.has(id));
  if (uncovered.length > 0) {
    throw new Error(
      `Masih ada mismatch yang tidak masuk mapping: ${uncovered.join(', ')}.`,
    );
  }
}

async function acquireExecutionLock(client, jobId) {
  const result = await client.query(
    `SELECT pg_try_advisory_lock(hashtext($1), hashtext($2)) AS acquired`,
    [EXECUTION_LOCK_NAMESPACE, jobId],
  );
  if (!result.rows[0]?.acquired) {
    throw new Error(
      'Execution lock job tidak dapat diperoleh. Hentikan/menahan runner terlebih dahulu.',
    );
  }
}

async function assertActiveJob(client, jobId) {
  const result = await client.query(
    `SELECT "status" FROM "SchoolDeletionJob" WHERE "id" = $1`,
    [jobId],
  );
  const status = result.rows[0]?.status;
  if (!status) throw new Error('Job penghapusan dari mapping tidak ditemukan.');
  if (!ACTIVE_JOB_STATUSES.has(status)) {
    throw new Error(
      `Status job ${status} tidak dapat diremediasi/dilanjutkan.`,
    );
  }
}

async function applyPlan(client, mapping, plan) {
  await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
  try {
    const job = await client.query(
      `SELECT "id", "school_id", "status" FROM "SchoolDeletionJob" WHERE "id" = $1 FOR UPDATE`,
      [mapping.jobId],
    );
    if (!job.rows[0] || !ACTIVE_JOB_STATUSES.has(job.rows[0].status)) {
      throw new Error('Status job berubah sebelum koreksi diterapkan.');
    }

    const oldRoles = await client.query(
      'SELECT sekolah_id FROM "JabatanSekolah" WHERE id = ANY($1::int[])',
      [plan.items.map((item) => item.oldJabatanId)],
    );
    const schoolIds = [
      ...new Set([job.rows[0].school_id, ...plan.items.map((item) => item.schoolId),
        ...oldRoles.rows.map((row) => row.sekolah_id)]),
    ].sort((left, right) => left - right);
    for (const schoolId of schoolIds) {
      await client.query(
        `SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
        [TENANT_LOCK_NAMESPACE, String(schoolId)],
      );
    }

    for (const item of plan.items) {
      if (item.status === 'ALREADY_FIXED') continue;
      const current = await client.query(
        `
          SELECT p."id",
                 p."sekolah_id",
                 p."jabatan_id",
                 old_role."sekolah_id" AS old_jabatan_school_id
          FROM "Pegawai" p
          JOIN "JabatanSekolah" old_role ON old_role."id" = p."jabatan_id"
          WHERE p."id" = $1
          FOR UPDATE
        `,
        [item.pegawaiId],
      );
      const target = await client.query(
        `
          SELECT "id", "sekolah_id"
          FROM "JabatanSekolah"
          WHERE "id" = $1
          FOR UPDATE
        `,
        [item.newJabatanId],
      );
      const row = current.rows[0];
      if (
        !row ||
        row.sekolah_id !== item.schoolId ||
        row.jabatan_id !== item.oldJabatanId ||
        row.old_jabatan_school_id === row.sekolah_id ||
        row.old_jabatan_school_id !== job.rows[0].school_id ||
        target.rows[0]?.sekolah_id !== item.schoolId
      ) {
        throw new Error(
          `Mapping stale untuk pegawaiId ${item.pegawaiId}; transaksi dibatalkan.`,
        );
      }

      const updated = await client.query(
        `
          UPDATE "Pegawai"
          SET "jabatan_id" = $1, "updated_at" = CURRENT_TIMESTAMP
          WHERE "id" = $2
            AND "sekolah_id" = $3
            AND "jabatan_id" = $4
        `,
        [item.newJabatanId, item.pegawaiId, item.schoolId, item.oldJabatanId],
      );
      if (updated.rowCount !== 1) {
        throw new Error(
          `Jumlah baris tidak sesuai untuk pegawaiId ${item.pegawaiId}; transaksi dibatalkan.`,
        );
      }
    }

    const remaining = await inventoryMismatches(client);
    if (remaining.length > 0) {
      throw new Error(
        `Masih ada ${remaining.length} mismatch setelah mapping; transaksi dibatalkan.`,
      );
    }
    await client.query('UPDATE "SchoolDeletionJob" SET next_attempt_at = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [mapping.jobId, MAINTENANCE_PAUSE]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

async function waitForVerifiedRelease(client, options, mapping) {
  while (true) {
    if (fs.existsSync(options.releaseFile)) {
      const receipt = JSON.parse(fs.readFileSync(options.releaseFile, 'utf8'));
      if (receipt.action !== 'resume' || receipt.jobId !== mapping.jobId ||
          receipt.revision !== options.expectedRelease) {
        throw new Error('Release receipt tidak cocok; durable pause dipertahankan.');
      }
      const ready = await client.query(`
        SELECT EXISTS(SELECT 1 FROM "_prisma_migrations"
          WHERE migration_name = $1 AND finished_at IS NOT NULL AND rolled_back_at IS NULL) AS migrated,
          EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid = '"Pegawai"'::regclass
            AND conname = 'Pegawai_sekolah_id_jabatan_id_fkey' AND convalidated) AS constrained
      `, [MIGRATION]);
      if (!ready.rows[0]?.migrated || !ready.rows[0]?.constrained) {
        throw new Error('Migration/FK belum terverifikasi; durable pause dipertahankan.');
      }
      if ((await inventoryMismatches(client)).length) {
        throw new Error('Mismatch muncul kembali; durable pause dipertahankan.');
      }
      const resumed = await client.query(`
        UPDATE "SchoolDeletionJob" SET next_attempt_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND next_attempt_at = $2 AND status = ANY($3::"SchoolDeletionStatus"[])
      `, [mapping.jobId, MAINTENANCE_PAUSE, [...ACTIVE_JOB_STATUSES]]);
      if (resumed.rowCount !== 1) throw new Error('Job berubah selama maintenance; resume ditolak.');
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

function normalizeRoleName(value) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('id');
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(
      `Issue 081 remediation gagal: ${error?.message || error?.code || 'unknown'}`,
    );
    process.exitCode = 1;
  });
}

module.exports = {
  normalizeRoleName,
  parseArguments,
  validateApplyOptions,
};
