import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

export default async function pegawaiSeed(prisma: PrismaClient) {
  const allSekolah = await prisma.sekolah.findMany();
  const password = await bcrypt.hash('password123', 10);

  for (const sekolah of allSekolah) {
    const jabatanList = await prisma.jabatanSekolah.findMany({
      where: { sekolah_id: sekolah.id },
    });

    const kepalaSekolahJabatan = jabatanList.find(j => j.name === 'Kepala Sekolah');
    const guruJabatan = jabatanList.find(j => j.name === 'Guru');

    if (kepalaSekolahJabatan) {
      const username = `kepala.${sekolah.username}`;
      const existing = await prisma.pegawai.findFirst({
        where: { username, sekolah_id: sekolah.id },
      });

      if (!existing) {
        await prisma.pegawai.create({
          data: {
            sekolah_id: sekolah.id,
            name: `Kepala ${sekolah.name}`,
            nip: `19700101${sekolah.id}001`,
            jabatan_id: kepalaSekolahJabatan.id,
            gender: 'laki_laki',
            status_pegawai: 'pns',
            status_aktif: 'aktif',
            username,
            password,
          },
        });
      }
    }

    if (guruJabatan) {
      const teachers = [
        { name: `Guru Matematika ${sekolah.name}`, username: `guru1.${sekolah.username}` },
        { name: `Guru Bahasa ${sekolah.name}`, username: `guru2.${sekolah.username}` },
      ];

      for (const t of teachers) {
        const existing = await prisma.pegawai.findFirst({
          where: { username: t.username, sekolah_id: sekolah.id },
        });

        if (!existing) {
          await prisma.pegawai.create({
            data: {
              sekolah_id: sekolah.id,
              name: t.name,
              nip: `19850101${sekolah.id}00${teachers.indexOf(t) + 2}`,
              jabatan_id: guruJabatan.id,
              gender: 'perempuan',
              status_pegawai: 'pppk',
              status_aktif: 'aktif',
              username: t.username,
              password,
            },
          });
        }
      }
    }
  }
}
