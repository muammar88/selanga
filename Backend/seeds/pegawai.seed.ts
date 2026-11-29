import { $Enums, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import {
  loadSeedJabatanRoleIds,
  seedJabatanKey,
  SeedJabatanReference,
} from './jabatanSekolah.seed';
import {
  SEED_JABATAN_ROLES,
  SeedJabatanRole,
  SeedSchoolKey,
} from './sekolahSeedFixtures';

type PegawaiFixture = {
  school: SeedSchoolKey;
  name: string;
  nip: string | null;
  photo?: string;
  jabatan: SeedJabatanRole;
  gender: $Enums.Gender;
  status_pegawai: $Enums.StatusPegawai;
  status_aktif: $Enums.StatusAktif;
  username: string;
  password: string;
};

const fixtures: PegawaiFixture[] = [
  {
    school: 'admin',
    name: 'Halim Sutrisno',
    nip: '123456789',
    photo: 'halim.jpg',
    jabatan: 'Kepala Sekolah',
    gender: 'laki_laki',
    status_pegawai: 'pns',
    status_aktif: 'aktif',
    username: 'halim',
    password: 'halim123',
  },
  {
    school: 'sman9abdya',
    name: 'Halim Sutrisno',
    nip: '123456789',
    photo: 'halim.jpg',
    jabatan: 'Kepala Sekolah',
    gender: 'laki_laki',
    status_pegawai: 'pns',
    status_aktif: 'aktif',
    username: 'halim',
    password: 'halim123',
  },
  {
    school: 'admin',
    name: 'Budi Santoso',
    nip: '198501011234567',
    photo: 'budi.jpg',
    jabatan: 'Guru',
    gender: 'laki_laki',
    status_pegawai: 'pns',
    status_aktif: 'aktif',
    username: 'budi1',
    password: 'budi123',
  },
  {
    school: 'admin',
    name: 'Andi Pratama',
    nip: '198602022345678',
    photo: 'andi.jpg',
    jabatan: 'Guru',
    gender: 'laki_laki',
    status_pegawai: 'pppk',
    status_aktif: 'aktif',
    username: 'andi1',
    password: 'andi123',
  },
  {
    school: 'admin',
    name: 'Ahmad Hidayat',
    nip: '198703033456789',
    photo: 'ahmad.jpg',
    jabatan: 'Guru',
    gender: 'laki_laki',
    status_pegawai: 'pns',
    status_aktif: 'aktif',
    username: 'ahmad1',
    password: 'ahmad123',
  },
  {
    school: 'admin',
    name: 'Rizky Kurniawan',
    nip: null,
    photo: 'rizky.jpg',
    jabatan: 'Teknisi',
    gender: 'laki_laki',
    status_pegawai: 'honorer',
    status_aktif: 'aktif',
    username: 'rizky1',
    password: 'rizky123',
  },
  {
    school: 'admin',
    name: 'Eko Kurniawan',
    nip: '198804045678901',
    photo: 'eko.jpg',
    jabatan: 'Guru',
    gender: 'laki_laki',
    status_pegawai: 'kontrak',
    status_aktif: 'aktif',
    username: 'eko1',
    password: 'eko123',
  },
  {
    school: 'admin',
    name: 'Rudi Lestari',
    nip: '198905056789012',
    jabatan: 'Guru',
    gender: 'laki_laki',
    status_pegawai: 'pns',
    status_aktif: 'nonaktif',
    username: 'rudi1',
    password: 'rudi123',
  },
  {
    school: 'admin',
    name: 'Faisal Saputra',
    nip: null,
    jabatan: 'Teknisi',
    gender: 'laki_laki',
    status_pegawai: 'honorer',
    status_aktif: 'aktif',
    username: 'faisal1',
    password: 'faisal123',
  },
  {
    school: 'admin',
    name: 'Siti Maulana',
    nip: '199006067890123',
    jabatan: 'Guru',
    gender: 'perempuan',
    status_pegawai: 'pppk',
    status_aktif: 'aktif',
    username: 'siti1',
    password: 'siti123',
  },
  {
    school: 'admin',
    name: 'Ani Santoso',
    nip: null,
    jabatan: 'Teknisi',
    gender: 'perempuan',
    status_pegawai: 'kontrak',
    status_aktif: 'aktif',
    username: 'ani1',
    password: 'ani123',
  },
  {
    school: 'admin',
    name: 'Dewi Pratama',
    nip: '199107088901234',
    jabatan: 'Teknisi',
    gender: 'perempuan',
    status_pegawai: 'pns',
    status_aktif: 'aktif',
    username: 'dewi1',
    password: 'dewi123',
  },
  {
    school: 'admin',
    name: 'Nur Hidayat',
    nip: '199208099012345',
    jabatan: 'Guru',
    gender: 'perempuan',
    status_pegawai: 'pns',
    status_aktif: 'aktif',
    username: 'nur1',
    password: 'nur123',
  },
  {
    school: 'admin',
    name: 'Fadilah Kurniawan',
    nip: null,
    jabatan: 'Teknisi',
    gender: 'perempuan',
    status_pegawai: 'honorer',
    status_aktif: 'pensiun',
    username: 'fadilah1',
    password: 'fadilah123',
  },
  {
    school: 'admin',
    name: 'Sari Lestari',
    nip: '199309101123456',
    jabatan: 'Guru',
    gender: 'perempuan',
    status_pegawai: 'pppk',
    status_aktif: 'aktif',
    username: 'sari1',
    password: 'sari123',
  },
  {
    school: 'admin',
    name: 'Fitriani Saputra',
    nip: null,
    jabatan: 'Guru',
    gender: 'perempuan',
    status_pegawai: 'kontrak',
    status_aktif: 'aktif',
    username: 'fitriani1',
    password: 'fitriani123',
  },
  {
    school: 'admin',
    name: 'Rahma Maulana',
    nip: '199410112234567',
    jabatan: 'Teknisi',
    gender: 'perempuan',
    status_pegawai: 'pns',
    status_aktif: 'aktif',
    username: 'rahma1',
    password: 'rahma123',
  },
];

export default async function pegawaiSeed(prisma: PrismaClient) {
  const jabatanReferences = await loadSeedJabatanRoleIds(
    prisma,
    ['admin', 'sman9abdya'],
    SEED_JABATAN_ROLES,
  );
  const data = await Promise.all(
    fixtures.map(async (fixture) => {
      const reference = requireRelationship(
        jabatanReferences,
        fixture.school,
        fixture.jabatan,
      );
      return {
        sekolah_id: reference.schoolId,
        name: fixture.name,
        nip: fixture.nip,
        photo: fixture.photo,
        jabatan_id: reference.jabatanId,
        gender: fixture.gender,
        status_pegawai: fixture.status_pegawai,
        status_aktif: fixture.status_aktif,
        username: fixture.username,
        password: await bcrypt.hash(fixture.password, 10),
        created_at: new Date(),
        updated_at: new Date(),
      };
    }),
  );

  await prisma.pegawai.createMany({
    data,
    skipDuplicates: true,
  });
}

function requireRelationship(
  references: Map<string, SeedJabatanReference>,
  school: SeedSchoolKey,
  role: SeedJabatanRole,
) {
  const reference = references.get(seedJabatanKey(school, role));
  if (!reference) {
    throw new Error(
      `pegawai.seed: jabatan "${role}" untuk sekolah fixture "${school}" tidak ditemukan. Jalankan jabatanSekolah.seed terlebih dahulu.`,
    );
  }
  return reference;
}
