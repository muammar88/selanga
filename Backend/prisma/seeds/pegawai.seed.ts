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
    ],
    skipDuplicates: true,
  });

  // for (const school of schools) {
  //   let jabatanGuru = await prisma.jabatanSekolah.findFirst({
  //     where: { sekolah_id: school.id, name: 'Guru' },
  //   });

  //   if (!jabatanGuru) {
  //     jabatanGuru = await prisma.jabatanSekolah.create({
  //       data: { sekolah_id: school.id, name: 'Guru' },
  //     });
  //     await prisma.jabatanSekolah.create({
  //       data: { sekolah_id: school.id, name: 'Tata Usaha' },
  //     });
  //   }

  //   // const count = Math.floor(Math.random() * 3) + 4;

  //   const passwordHalim = await bcrypt.hash('halim123', 10);

  //   await prisma.pegawai.createMany({
  //     data: [
  //       {
  //         sekolah_id: school.id,
  //         name: 'Halim Sutrisno',
  //         nip: '123456789',
  //         jabatan_id: 1,
  //         gender: 'laki_laki',
  //         status_pegawai: 'pns',
  //         status_aktif: 'aktif',
  //         username: 'halim',
  //         password: passwordHalim,
  //         created_at: new Date(),
  //         updated_at: new Date(),
  //       },
  //     ],
  //     skipDuplicates: true,
  //   });

  //   // for (let i = 0; i < count; i++) {
  //   //   const isLaki = Math.random() > 0.5;
  //   //   const gender = isLaki ? $Enums.Gender.laki_laki : $Enums.Gender.perempuan;
  //   //   const fnames = isLaki ? firstNamesLaki : firstNamesPr;

  //   //   const fname = fnames[Math.floor(Math.random() * fnames.length)];
  //   //   const lname = lastNames[Math.floor(Math.random() * lastNames.length)];
  //   //   const name = `${fname} ${lname}`;

  //   //   // const statusPegawai =
  //   //   //   statusPegawais[Math.floor(Math.random() * statusPegawais.length)];
  //   //   // const username = `${fname.toLowerCase()}${Math.floor(Math.random() * 1000)}`;

  //   //   // await prisma.pegawai.create({
  //   //   //   data: {
  //   //   //     sekolah_id: school.id,
  //   //   //     name: name,
  //   //   //     nip:
  //   //   //       statusPegawai === $Enums.StatusPegawai.pns
  //   //   //         ? `198${Math.floor(Math.random() * 90000000000000)
  //   //   //             .toString()
  //   //   //             .padStart(15, '0')}`
  //   //   //         : null,
  //   //   //     jabatan_id: jabatanGuru.id, // Kita assign random guru
  //   //   //     gender: gender,
  //   //   //     status_pegawai: statusPegawai,
  //   //   //     status_aktif: $Enums.StatusAktif.aktif,
  //   //   //     username: username,
  //   //   //     password: password,
  //   //   //   },
  //   //   // });

  //   //   const passwordHalim = await bcrypt.hash('halim123', 10);

  //   //   await prisma.pegawai.createMany({
  //   //     data: [
  //   //       {
  //   //         sekolah_id: 1,
  //   //         name: 'Halim Sutrisno',
  //   //         nip: '123456789',
  //   //         jabatan_id: 1,
  //   //         gender: 'laki_laki',
  //   //         status_pegawai: 'pns',
  //   //         status_aktif: 'aktif',
  //   //         username: 'halim',
  //   //         password: passwordHalim,
  //   //         created_at: new Date(),
  //   //         updated_at: new Date(),
  //   //       },
  //   //     ],
  //   //     skipDuplicates: true,
  //   //   });
  //   // }
  // }
}
