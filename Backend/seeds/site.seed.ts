import { Prisma, PrismaClient, TypeSite } from '@prisma/client';

export interface SiteFixture {
  id: number;
  name: string;
  url: string;
  ssl: string;
  type: TypeSite;
}

export const siteFixtures: readonly SiteFixture[] = [
  {
    id: 1,
    name: 'Selanga',
    url: 'http://selanga.local:5173',
    ssl: 'https://selanga.local:5173',
    type: TypeSite.selanga,
  },
  {
    id: 2,
    name: 'Selanga',
    url: 'http://selanga.local:3000',
    ssl: 'https://selanga.local:3000',
    type: TypeSite.selanga,
  },
  {
    id: 3,
    name: 'Selanga',
    url: 'http://selanga.com',
    ssl: 'https://selanga.com',
    type: TypeSite.selanga,
  },
  {
    id: 4,
    name: 'SMA Negeri 9 Abdya',
    url: 'http://demo.selanga.com',
    ssl: 'https://demo.selanga.com',
    type: TypeSite.sekolah,
  },
  {
    id: 5,
    name: 'SMA Negeri 9 Abdya',
    url: 'http://sman9abdya.local:5173',
    ssl: 'https://sman9abdya.local:5173',
    type: TypeSite.sekolah,
  },
  {
    id: 6,
    name: 'SMA Negeri 9 Abdya',
    url: 'http://sman9abdya.local:3000',
    ssl: 'https://sman9abdya.local:3000',
    type: TypeSite.sekolah,
  },
  {
    id: 7,
    name: 'SMA Negeri 3 Banda Aceh',
    url: 'http://sman3bandaaceh.local:5173',
    ssl: 'https://sman3bandaaceh.local:5173',
    type: TypeSite.sekolah,
  },
  {
    id: 8,
    name: 'SMA Lab School Unsyiah',
    url: 'http://smalabschoolunsyiah.local:5173',
    ssl: 'https://smalabschoolunsyiah.local:5173',
    type: TypeSite.sekolah,
  },
  {
    id: 9,
    name: 'SMA 10 Fajar Harapan',
    url: 'http://sma10fajarharapan.local',
    ssl: 'https://sma10fajarharapan.local',
    type: TypeSite.sekolah,
  },
];

const expectedSchoolUuidsBySiteId: Readonly<Record<number, readonly string[]>> =
  {
    4: ['6ba7b810-9dad-11d1-80b4-00c04fd430c8'],
    5: [
      '550e8400-e29b-41d4-a716-446655440000',
      'd3f1c7aa-5b4e-4d91-8f72-2a9e6c4b7f13',
    ],
    7: ['6ba7b811-9dad-11d1-80b4-00c04fd430c8'],
    8: ['6ba7b812-9dad-11d1-80b4-00c04fd430c8'],
    9: ['6ba7b813-9dad-11d1-80b4-00c04fd430c8'],
  };

interface ExistingFixtureSite {
  id: number;
  name: string | null;
  url: string | null;
  ssl: string | null;
  type: TypeSite;
  sekolah: Array<{ uuid: string }>;
}

function host(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

function hasFixtureIdentity(
  existing: ExistingFixtureSite,
  fixture: SiteFixture,
): boolean {
  const existingName = existing.name?.trim().toLowerCase();
  const fixtureName = fixture.name.trim().toLowerCase();
  if (existingName === fixtureName) return true;

  const fixtureHosts = new Set(
    [host(fixture.url), host(fixture.ssl)].filter(
      (value): value is string => value != null,
    ),
  );
  return [host(existing.url), host(existing.ssl)].some(
    (value) => value != null && fixtureHosts.has(value),
  );
}

function assertFixtureOwnership(existingSites: ExistingFixtureSite[]) {
  for (const existing of existingSites) {
    const fixture = siteFixtures.find((site) => site.id === existing.id);
    if (!fixture) continue;

    const expectedUuids = new Set(
      (expectedSchoolUuidsBySiteId[existing.id] ?? []).map((uuid) =>
        uuid.toLowerCase(),
      ),
    );
    const unexpectedSchool = existing.sekolah.find(
      (school) => !expectedUuids.has(school.uuid.toLowerCase()),
    );

    if (
      unexpectedSchool ||
      (existing.sekolah.length === 0 && !hasFixtureIdentity(existing, fixture))
    ) {
      throw new Error(
        `[siteSeed] Benturan kepemilikan pada Site ID ${existing.id}. ` +
          'Tidak ada data yang diubah.',
      );
    }
  }
}

export default async function siteSeed(prisma: PrismaClient) {
  await prisma.$transaction(
    async (transaction) => {
      const existingSites = await transaction.site.findMany({
        where: { id: { in: siteFixtures.map((site) => site.id) } },
        select: {
          id: true,
          name: true,
          url: true,
          ssl: true,
          type: true,
          sekolah: { select: { uuid: true } },
        },
      });
      assertFixtureOwnership(existingSites);

      for (const site of siteFixtures) {
        await transaction.site.upsert({
          where: { id: site.id },
          create: {
            id: site.id,
            name: site.name,
            url: site.url,
            ssl: site.ssl,
            type: site.type,
          },
          update: {
            name: site.name,
            url: site.url,
            ssl: site.ssl,
            type: site.type,
          },
        });
      }
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  for (const site of siteFixtures) {
    console.log(`[siteSeed] Site ${site.id} siap: ${site.name} (${site.url})`);
  }

  return siteFixtures;
}
