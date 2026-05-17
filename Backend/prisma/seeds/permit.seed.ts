import { PrismaClient } from '@prisma/client';

export default async function permitSeed(prisma: PrismaClient) {
  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const pegawaiList = await prisma.pegawai.findMany({ where: { sekolah_id: school.id } });
    const halim = pegawaiList.find(p => p.username === 'halim');
    if (!halim) continue;

    // Delete existing permits for halim to keep it clean and idempotent
    await prisma.permit.deleteMany({
      where: { pegawai_id: halim.id }
    });

    const permitDate = new Date(2026, 4, 13); // May 13, 2026

    await prisma.permit.create({
      data: {
        sekolah_id: school.id,
        pegawai_id: halim.id,
        start_permit_date: permitDate,
        end_permit_date: permitDate,
        type: 'sakit',
        created_at: new Date(),
        updated_at: new Date(),
      }
    });
  }
}