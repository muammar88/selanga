import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

const TENANT_WRITE_LOCK_NAMESPACE = 'selanga-school-tenant-write-v1';

export async function acquireSchoolTenantWriteLock(
  tx: Prisma.TransactionClient,
  sekolahId: number,
) {
  await tx.$executeRaw(Prisma.sql`
    SELECT pg_advisory_xact_lock(
      hashtext(${TENANT_WRITE_LOCK_NAMESPACE}),
      hashtext(${String(sekolahId)})
    )
  `);
}

export async function lockWritableSchool(
  tx: Prisma.TransactionClient,
  sekolahId: number,
) {
  await acquireSchoolTenantWriteLock(tx, sekolahId);
  return assertWritableSchoolState(tx, sekolahId, true);
}

export async function assertSchoolTenantWritable(
  tx: Prisma.TransactionClient,
  sekolahId: number,
) {
  return assertWritableSchoolState(tx, sekolahId, false);
}

async function assertWritableSchoolState(
  tx: Prisma.TransactionClient,
  sekolahId: number,
  forUpdate: boolean,
) {
  const rows = await tx.$queryRaw<
    Array<{
      id: number;
      name: string | null;
      deletion_requested_at: Date | null;
    }>
  >(Prisma.sql`
    SELECT "id", "name", "deletion_requested_at"
    FROM "Sekolah"
    WHERE "id" = ${sekolahId}
    ${forUpdate ? Prisma.sql`FOR UPDATE` : Prisma.empty}
  `);
  const school = rows[0];
  if (!school) {
    throw new NotFoundException('Sekolah tidak ditemukan');
  }
  if (school.deletion_requested_at) {
    throw new ConflictException({
      message:
        'Sekolah sedang dihapus. Perubahan data dan file baru tidak dapat diproses.',
      reason_code: 'SCHOOL_DELETION_IN_PROGRESS',
    });
  }
  return school;
}
