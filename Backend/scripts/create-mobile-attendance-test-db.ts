import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const DATABASE_NAME = 'selanga_mobile_attendance_test';

async function main() {
  const configuredUrl = process.env.DATABASE_URL?.trim();
  if (!configuredUrl) {
    throw new Error('DATABASE_URL belum tersedia');
  }

  const maintenanceUrl = new URL(configuredUrl);
  maintenanceUrl.pathname = '/postgres';
  const prisma = new PrismaClient({
    datasourceUrl: maintenanceUrl.toString(),
  });

  try {
    const existing = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM pg_database
        WHERE datname = ${DATABASE_NAME}
      ) AS "exists"
    `;
    if (!existing[0]?.exists) {
      await prisma.$executeRawUnsafe(`CREATE DATABASE "${DATABASE_NAME}"`);
      console.log(`Database uji ${DATABASE_NAME} dibuat.`);
    } else {
      console.log(`Database uji ${DATABASE_NAME} sudah tersedia.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
