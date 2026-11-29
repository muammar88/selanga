export const SEED_SCHOOLS = [
  {
    key: 'admin',
    uuid: '550e8400-e29b-41d4-a716-446655440000',
  },
  {
    key: 'sman9abdya',
    uuid: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
  },
  {
    key: 'sman9abdyato',
    uuid: 'd3f1c7aa-5b4e-4d91-8f72-2a9e6c4b7f13',
  },
  {
    key: 'sman3bna',
    uuid: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
  },
  {
    key: 'labschool',
    uuid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
  },
  {
    key: 'sman10fh',
    uuid: '6ba7b813-9dad-11d1-80b4-00c04fd430c8',
  },
] as const;

export type SeedSchoolKey = (typeof SEED_SCHOOLS)[number]['key'];

export const SEED_JABATAN_ROLES = [
  'Kepala Sekolah',
  'Guru',
  'Teknisi',
] as const;

export type SeedJabatanRole = (typeof SEED_JABATAN_ROLES)[number];
