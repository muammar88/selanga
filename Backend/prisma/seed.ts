import { PrismaClient } from '@prisma/client';

import adminSeed from './seeds/admin.seed';
import jabatanDefaultSeed from './seeds/jabatanDefault.seed';
import jabatanSekolahSeed from './seeds/jabatanSekolah.seed';
import menuSeed from './seeds/menu.seed';
import menuAdminSeed from './seeds/menuAdmin.seed';
import pegawaiSeed from './seeds/pegawai.seed';
import sekolahSeed from './seeds/sekolah.seed';
import subMenuSeed from './seeds/subMenu.seed';
import subMenuAdminSeed from './seeds/subMenuAdmin.seed';
import tabSeed from './seeds/tab.seed';
import tabAdminSeed from './seeds/tabAdmin.seed';
import workDaySeed from './seeds/workDay.seed';
import subjectSeed from './seeds/subjectSeed';
import roomSeed from './seeds/roomSeed';
import streamSeed from './seeds/streamSeed';
import kelasSeed from './seeds/kelasSeed';
import workTimeSeed from './seeds/workTime.seed';
import permitSeed from './seeds/permit.seed';
import presensiSeed from './seeds/presensi.seed';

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

  console.log('Seeding Stream...');
  await streamSeed(prisma);

  console.log('Seeding Kelas...');
  await kelasSeed(prisma);

  console.log('Seeding Work Time...');
  await workTimeSeed(prisma);

  console.log('Seeding Permit...');
  await permitSeed(prisma);

  console.log('Seeding Presensi...');
  await presensiSeed(prisma);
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
