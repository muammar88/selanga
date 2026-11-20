export default async function jabatanDefaultSeed(prisma) {
  await prisma.jabatanDefault.createMany({
    data: [
      {
        name: 'Kepala Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Pengawas Pembina',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Guru',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Tata Usaha',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Operator Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Pustakawan',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Satpam',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Penjaga Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Cleaning Service',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
