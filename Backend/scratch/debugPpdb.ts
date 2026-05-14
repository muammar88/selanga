import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sekolahs = await prisma.sekolah.findMany({
    where: { theme_path: 'sma9abdya' },
    include: {
      ppdb: {
        where: { active: true }
      }
    }
  });

  console.log('--- DEBUG SCHOOLS ---');
  sekolahs.forEach(s => {
    console.log(`School: ${s.name} (UUID: ${s.uuid})`);
    console.log(`Active PPDB Count: ${s.ppdb.length}`);
    if (s.ppdb.length > 0) {
      console.log(`PPDB Status: ${s.ppdb[0].active ? 'ACTIVE' : 'INACTIVE'}`);
      console.log(`Dates: ${s.ppdb[0].start_date} to ${s.ppdb[0].end_date}`);
    }
    console.log('---');
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
