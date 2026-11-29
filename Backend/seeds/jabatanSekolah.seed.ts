import { PrismaClient } from '@prisma/client';
import { indexUniqueReferences, requireReference } from './seedReference';
import {
  SEED_JABATAN_ROLES,
  SEED_SCHOOLS,
  SeedJabatanRole,
  SeedSchoolKey,
} from './sekolahSeedFixtures';

const SEED_NAME = 'jabatanSekolah.seed';

export type SeedJabatanReference = {
  schoolId: number;
  jabatanId: number;
};

export function seedJabatanKey(
  schoolKey: SeedSchoolKey,
  role: SeedJabatanRole,
) {
  return `${schoolKey}:${role}`;
}

async function resolveSeedSchools(
  prisma: PrismaClient,
  schoolKeys: readonly SeedSchoolKey[],
) {
  const fixtures = SEED_SCHOOLS.filter((school) =>
    schoolKeys.includes(school.key),
  );
  const schools = await prisma.sekolah.findMany({
    where: { uuid: { in: fixtures.map((school) => school.uuid) } },
    select: { id: true, uuid: true },
  });
  const byUuid = indexUniqueReferences(
    schools,
    (school) => school.uuid,
    SEED_NAME,
    'UUID sekolah fixture',
  );

  return new Map(
    fixtures.map((fixture) => [
      fixture.key,
      requireReference(
        byUuid,
        fixture.uuid,
        SEED_NAME,
        `sekolah fixture "${fixture.key}"`,
        'sekolah.seed',
      ),
    ]),
  );
}

export async function loadSeedJabatanRoleIds(
  prisma: PrismaClient,
  schoolKeys: readonly SeedSchoolKey[],
  roles: readonly SeedJabatanRole[] = SEED_JABATAN_ROLES,
) {
  const schools = await resolveSeedSchools(prisma, schoolKeys);
  const schoolIds = [...schools.values()].map((school) => school.id);
  const rows = await prisma.jabatanSekolah.findMany({
    where: {
      sekolah_id: { in: schoolIds },
      name: { in: [...roles] },
    },
    select: { id: true, sekolah_id: true, name: true },
  });
  const byRole = indexUniqueReferences(
    rows.filter(
      (row) =>
        row.name &&
        roles.includes(row.name as SeedJabatanRole) &&
        schoolIds.includes(row.sekolah_id),
    ),
    (row) => `${row.sekolah_id}:${row.name}`,
    SEED_NAME,
    'nama jabatan dalam satu sekolah',
  );
  const result = new Map<string, SeedJabatanReference>();

  for (const schoolKey of schoolKeys) {
    const school = requireReference(
      schools,
      schoolKey,
      SEED_NAME,
      `sekolah fixture "${schoolKey}"`,
      'sekolah.seed',
    );
    for (const role of roles) {
      const row = requireReference(
        byRole,
        `${school.id}:${role}`,
        SEED_NAME,
        `jabatan "${role}" pada sekolah fixture "${schoolKey}"`,
        'jabatanSekolah.seed',
      );
      result.set(seedJabatanKey(schoolKey, role), {
        schoolId: school.id,
        jabatanId: row.id,
      });
    }
  }

  return result;
}

export default async function jabatanSekolahSeed(prisma: PrismaClient) {
  const schools = await resolveSeedSchools(
    prisma,
    SEED_SCHOOLS.map((school) => school.key),
  );
  const existing = await prisma.jabatanSekolah.findMany({
    where: {
      sekolah_id: {
        in: [...schools.values()].map((school) => school.id),
      },
      name: { in: [...SEED_JABATAN_ROLES] },
    },
    select: { id: true, sekolah_id: true, name: true },
  });
  const byRole = indexUniqueReferences(
    existing,
    (row) => `${row.sekolah_id}:${row.name}`,
    SEED_NAME,
    'nama jabatan dalam satu sekolah',
  );

  for (const schoolKey of SEED_SCHOOLS.map((school) => school.key)) {
    const school = requireReference(
      schools,
      schoolKey,
      SEED_NAME,
      `sekolah fixture "${schoolKey}"`,
      'sekolah.seed',
    );
    for (const role of SEED_JABATAN_ROLES) {
      if (byRole.has(`${school.id}:${role}`)) continue;
      const created = await prisma.jabatanSekolah.create({
        data: {
          sekolah_id: school.id,
          name: role,
          created_at: new Date(),
          updated_at: new Date(),
        },
        select: { id: true, sekolah_id: true, name: true },
      });
      byRole.set(`${created.sekolah_id}:${created.name}`, created);
    }
  }
}
