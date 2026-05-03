import { $Enums, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

export default async function pegawaiSeed(prisma: PrismaClient) {
  const password = await bcrypt.hash('password123', 10);

  const firstNamesLaki = [
    'Budi',
    'Andi',
    'Ahmad',
    'Rizky',
    'Eko',
    'Rudi',
    'Faisal',
    'Hendra',
  ];
  const firstNamesPr = [
    'Siti',
    'Ani',
    'Dewi',
    'Nur',
    'Fadilah',
    'Sari',
    'Fitriani',
    'Rahma',
  ];
  const lastNames = [
    'Santoso',
    'Pratama',
    'Hidayat',
    'Kurniawan',
    'Sari',
    'Lestari',
    'Saputra',
    'Maulana',
  ];

  const statusPegawais = [
    $Enums.StatusPegawai.pns,
    $Enums.StatusPegawai.pppk,
    $Enums.StatusPegawai.honorer,
    $Enums.StatusPegawai.kontrak,
  ];

  // const schools = await prisma.sekolah.findMany();

  const passwordHalim = await bcrypt.hash('halim123', 10);
  const passwordBudi = await bcrypt.hash('budi123', 10);
  const passwordAndi = await bcrypt.hash('andi123', 10);
  const passwordAhmad = await bcrypt.hash('ahmad123', 10);
  const passwordRizky = await bcrypt.hash('rizky123', 10);
  const passwordEko = await bcrypt.hash('eko123', 10);
  const passwordRudi = await bcrypt.hash('rudi123', 10);
  const passwordFaisal = await bcrypt.hash('faisal123', 10);
  const passwordSiti = await bcrypt.hash('siti123', 10);
  const passwordAni = await bcrypt.hash('ani123', 10);
  const passwordDewi = await bcrypt.hash('dewi123', 10);
  const passwordNur = await bcrypt.hash('nur123', 10);
  const passwordFadilah = await bcrypt.hash('fadilah123', 10);
  const passwordSari = await bcrypt.hash('sari123', 10);
  const passwordFitriani = await bcrypt.hash('fitriani123', 10);
  const passwordRahma = await bcrypt.hash('rahma123', 10);

  await prisma.pegawai.createMany({
    data: [
      {
        sekolah_id: 1,
        name: 'Halim Sutrisno',
        nip: '123456789',
        jabatan_id: 1,
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: 'halim',
        password: passwordHalim,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Budi Santoso',
        nip: '198501011234567',
        jabatan_id: 2,
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: 'budi1',
        password: passwordBudi,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Andi Pratama',
        nip: '198602022345678',
        jabatan_id: 2,
        gender: 'laki_laki',
        status_pegawai: 'pppk',
        status_aktif: 'aktif',
        username: 'andi1',
        password: passwordAndi,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Ahmad Hidayat',
        nip: '198703033456789',
        jabatan_id: 2,
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: 'ahmad1',
        password: passwordAhmad,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Rizky Kurniawan',
        nip: null,
        jabatan_id: 3,
        gender: 'laki_laki',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
        username: 'rizky1',
        password: passwordRizky,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Eko Sari',
        nip: '198804045678901',
        jabatan_id: 2,
        gender: 'laki_laki',
        status_pegawai: 'kontrak',
        status_aktif: 'aktif',
        username: 'eko1',
        password: passwordEko,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Rudi Lestari',
        nip: '198905056789012',
        jabatan_id: 2,
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'nonaktif',
        username: 'rudi1',
        password: passwordRudi,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Faisal Saputra',
        nip: null,
        jabatan_id: 3,
        gender: 'laki_laki',
        status_pegawai: 'honorer',
        status_aktif: 'aktif',
        username: 'faisal1',
        password: passwordFaisal,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Siti Maulana',
        nip: '199006067890123',
        jabatan_id: 2,
        gender: 'perempuan',
        status_pegawai: 'pppk',
        status_aktif: 'aktif',
        username: 'siti1',
        password: passwordSiti,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Ani Santoso',
        nip: null,
        jabatan_id: 3,
        gender: 'perempuan',
        status_pegawai: 'kontrak',
        status_aktif: 'aktif',
        username: 'ani1',
        password: passwordAni,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Dewi Pratama',
        nip: '199107088901234',
        jabatan_id: 3,
        gender: 'perempuan',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: 'dewi1',
        password: passwordDewi,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Nur Hidayat',
        nip: '199208099012345',
        jabatan_id: 2,
        gender: 'perempuan',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: 'nur1',
        password: passwordNur,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Fadilah Kurniawan',
        nip: null,
        jabatan_id: 3,
        gender: 'perempuan',
        status_pegawai: 'honorer',
        status_aktif: 'pensiun',
        username: 'fadilah1',
        password: passwordFadilah,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Sari Lestari',
        nip: '199309101123456',
        jabatan_id: 2,
        gender: 'perempuan',
        status_pegawai: 'pppk',
        status_aktif: 'aktif',
        username: 'sari1',
        password: passwordSari,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Fitriani Saputra',
        nip: null,
        jabatan_id: 2,
        gender: 'perempuan',
        status_pegawai: 'kontrak',
        status_aktif: 'aktif',
        username: 'fitriani1',
        password: passwordFitriani,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Rahma Maulana',
        nip: '199410112234567',
        jabatan_id: 3,
        gender: 'perempuan',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: 'rahma1',
        password: passwordRahma,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
