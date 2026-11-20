import { PrismaClient } from '@prisma/client';

export default async function logsSeed(prisma: PrismaClient) {
  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const logs = [
      {
        sekolah_id: school.id,
        action: 'LOGIN',
        module: 'AUTH',
        description: 'User logged in to the system',
        ip_address: '192.168.1.1',
      },
      {
        sekolah_id: school.id,
        action: 'CREATE',
        module: 'PEGAWAI',
        description: 'Created new pegawai: Budi Santoso',
        ip_address: '192.168.1.5',
      },
      {
        sekolah_id: school.id,
        action: 'UPDATE',
        module: 'SISWA',
        description: 'Updated student profile: Ahmad Fauzi',
        ip_address: '192.168.1.10',
      },
      {
        sekolah_id: school.id,
        action: 'DELETE',
        module: 'AGENDA',
        description: 'Deleted agenda: Rapat Guru',
        ip_address: '192.168.1.2',
      },
      {
        sekolah_id: school.id,
        action: 'UPDATE',
        module: 'PPDB',
        description: 'Updated PPDB status for applicant #123',
        ip_address: '192.168.1.20',
      },
    ];

    for (const log of logs) {
      await prisma.logs.create({
        data: {
          ...log,
          created_at: new Date(),
        },
      });
    }
  }
}
