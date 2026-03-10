import { PrismaClient } from '@prisma/client';

import adminSeed from './seeds/admin.seed';
import menuSeed from './seeds/menu.seed';
import submenuSeed from './seeds/submenu.seed';
import jabatanDefaultSeed from './seeds/jabatanDefault.seed';
import workDaySeed from './seeds/workDay.seed';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Admin...');
  await adminSeed(prisma);

  console.log('Seeding Menu...');
  await menuSeed(prisma);

  console.log('Seeding Submenu...');
  await submenuSeed(prisma);

  console.log('Seeding Jabatan Default...');
  await jabatanDefaultSeed(prisma);

  console.log('Seeding Work Day...');
  await workDaySeed(prisma);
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
