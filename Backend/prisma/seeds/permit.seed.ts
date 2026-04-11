import { PrismaClient } from '@prisma/client';

export default async function permitSeed(prisma: PrismaClient) {
  await prisma.permit.createMany({
    data: [
      {
        sekolah_id: 1,
        pegawai_id: 3,
        start_permit_date: new Date(),
        end_permit_date: new Date(
          new Date().getTime() + 7 * 24 * 60 * 60 * 1000,
        ),
        type: 'cuti_hamil',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
