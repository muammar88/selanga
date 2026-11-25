import { PrismaClient } from '@prisma/client';

import adminSeed from '../seeds/admin.seed';
import annualHollidaySeed from '../seeds/annualHolliday.seed';
import groupSekolahSeed from '../seeds/grup.seed';
import jabatanDefaultSeed from '../seeds/jabatanDefault.seed';
import jabatanSekolahSeed from '../seeds/jabatanSekolah.seed';
import kelasSeed from '../seeds/kelasSeed';
import menuSeed from '../seeds/menu.seed';
import menuAdminSeed from '../seeds/menuAdmin.seed';
import oneTimeHollidaySeed from '../seeds/oneTimeHolliday.seed';
import pegawaiSeed from '../seeds/pegawai.seed';
import permitSeed from '../seeds/permit.seed';
import presensiSeed from '../seeds/presensi.seed';
import roomSeed from '../seeds/roomSeed';
import sekolahSeed from '../seeds/sekolah.seed';
import siteSeed from '../seeds/site.seed';
import sppSeed from '../seeds/spp.seed';
import sppSiswaSeed from '../seeds/sppSiswa.seed';
import streamSeed from '../seeds/streamSeed';
import subjectScheduleSeed from '../seeds/subjectSchedule.seed';
import subjectSeed from '../seeds/subjectSeed';
import subMenuSeed from '../seeds/subMenu.seed';
import subMenuAdminSeed from '../seeds/subMenuAdmin.seed';
import tabSeed from '../seeds/tab.seed';
import tabAdminSeed from '../seeds/tabAdmin.seed';
import workDaySeed from '../seeds/workDay.seed';
import workTimeSeed from '../seeds/workTime.seed';
import tahunAjaranSeed from '../seeds/tahunAjaran.seed';
import ppdbSeed from '../seeds/ppdb.seed';
import pendaftarPpdbSeed from '../seeds/pendaftarPpdb';
import ppdbLandingSeed from '../seeds/ppdbLanding.seed';
import logsSeed from '../seeds/logs.seed';
import userSekolahSeed from '../seeds/user.seed';
import beritaSeed from '../seeds/berita.seed';
import gallerySeed from '../seeds/gallery.seed';
import agendaSeed from '../seeds/agenda.seed';
import pengumumanSeed from '../seeds/pengumuman.seed';
import strukturSeed from '../seeds/struktur.seed';
import ekstrakurikulerSeed from '../seeds/ekstrakurikuler.seed';
import studentAttendanceSeed from '../seeds/studentAttendance.seed';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Site...');
  await siteSeed(prisma);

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

  console.log('Seeding Tahun Ajaran...');
  await tahunAjaranSeed(prisma);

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

  console.log('Seeding One Time Holiday...');
  await oneTimeHollidaySeed(prisma);

  console.log('Seeding Annual Holiday...');
  await annualHollidaySeed(prisma);

  console.log('Seeding Subject Schedule...');
  await subjectScheduleSeed(prisma);

  console.log('Seeding Group Sekolah...');
  await groupSekolahSeed(prisma);

  console.log('Seeding SPP Fee...');
  await sppSeed(prisma);

  console.log('Seeding SPP Siswa...');
  await sppSiswaSeed(prisma);

  console.log('Seeding PPDB...');
  await ppdbSeed(prisma);

  console.log('Seeding Pendaftar PPDB...');
  await pendaftarPpdbSeed(prisma);

  console.log('Seeding PPDB Landing Data...');
  await ppdbLandingSeed(prisma);

  console.log('Seeding Logs...');
  await logsSeed(prisma);

  console.log('Seeding UserSekolah...');
  await userSekolahSeed(prisma);

  console.log('Seeding Berita...');
  await beritaSeed(prisma);

  console.log('Seeding Gallery...');
  await gallerySeed(prisma);

  console.log('Seeding Agenda...');
  await agendaSeed(prisma);

  console.log('Seeding Pengumuman...');
  await pengumumanSeed(prisma);

  console.log('Seeding Struktur Organisasi...');
  await strukturSeed(prisma);

  console.log('Seeding Ekstrakurikuler...');
  await ekstrakurikulerSeed(prisma);

  // Run last so attendance history points at the final students, classes,
  // schedules, academic year, teacher, and navigation permissions.
  console.log('Seeding Dummy Absensi Siswa SMAN 9 Abdya...');
  await studentAttendanceSeed(prisma);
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
