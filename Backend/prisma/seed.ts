import { PrismaClient } from '@prisma/client';

import adminSeed from './seeds/admin.seed';
import tabAdminSeed from './seeds/tabAdmin.seed';
import menuAdminSeed from './seeds/menuAdmin.seed';
import subMenuAdminSeed from './seeds/subMenuAdmin.seed';
import jabatanDefaultSeed from './seeds/jabatanDefault.seed';
import workDaySeed from './seeds/workDay.seed';
import sekolahSeed from './seeds/sekolahSeed';
import pegawaiSeed from './seeds/pegawaiSeed';
import tabSeed from './seeds/tab.seed';
import menuSeed from './seeds/menu.seed';
import subMenuSeed from './seeds/subMenu.seed';
import jabatanSekolahSeed from './seeds/jabatanSekolah.seed';
import subjectSeed from './seeds/subjectSeed';
import roomSeed from './seeds/roomSeed';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Admin...');
  await adminSeed(prisma);

  console.log('Seeding Tab Admin...');
  await tabAdminSeed(prisma);

  console.log('Seeding Menu Admin...');
  await menuAdminSeed(prisma);

  console.log('Seeding Submenu...');
  await subMenuAdminSeed(prisma);

  console.log('Seeding Jabatan Default...');
  await jabatanDefaultSeed(prisma);

  console.log('Seeding Work Day...');
  await workDaySeed(prisma);

  console.log('Seeding Sekolah...');
  await sekolahSeed(prisma);

  // console.log('Seeding Pegawai...');
  // await pegawaiSeed(prisma);

  console.log('Seeding Tab');
  await tabSeed(prisma);

  console.log('Seeding Menu');
  await menuSeed(prisma);

  console.log('Seeding SubMenu');
  await subMenuSeed(prisma);

  console.log('Seeding Jabatan Sekolah...');
  await jabatanSekolahSeed(prisma);

  console.log('Seeding Pegawai...');
  await pegawaiSeed(prisma);

  console.log('Seeding Subject...');
  await subjectSeed(prisma);

  console.log('Seeding Room...');
  await roomSeed(prisma);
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
