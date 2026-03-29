import { PrismaClient } from '@prisma/client';

import adminSeed from './seeds/admin.seed';
import tabAdminSeed from './seeds/tabAdmin.seed';
import menuAdminSeed from './seeds/menuAdmin.seed';
import subMenuSeed from './seeds/subMenuAdmin.seed';
import jabatanDefaultSeed from './seeds/jabatanDefault.seed';
import workDaySeed from './seeds/workDay.seed';
import sekolahSeed from './seeds/sekolahSeed';
import tabSeed from './seeds/tab.seed';
import menuSeed from './seeds/menu.seed';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Admin...');
  await adminSeed(prisma);

  console.log('Seeding Tab Admin...');
  await tabAdminSeed(prisma);

  console.log('Seeding Menu Admin...');
  await menuAdminSeed(prisma);

  console.log('Seeding Submenu...');
  await subMenuSeed(prisma);

  console.log('Seeding Jabatan Default...');
  await jabatanDefaultSeed(prisma);

  console.log('Seeding Work Day...');
  await workDaySeed(prisma);

  console.log('Seeding Sekolah...');
  await sekolahSeed(prisma);

  console.log('Seeding Menu');
  await menuSeed(prisma);

  console.log('Seeding Tab');
  await tabSeed(prisma);
  //
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
