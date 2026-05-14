import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sekolahList = await prisma.sekolah.findMany();

  for (const sekolah of sekolahList) {
    console.log(`Checking school: ${sekolah.name}`);
    
    let activePpdb = await prisma.ppdb.findFirst({
      where: {
        sekolah_id: sekolah.id,
        active: true,
      },
    });

    if (!activePpdb) {
      console.log(`No active PPDB for ${sekolah.name}. Creating or activating one...`);
      
      // Try to find any PPDB first
      const existingPpdb = await prisma.ppdb.findFirst({
        where: { sekolah_id: sekolah.id }
      });

      if (existingPpdb) {
        activePpdb = await prisma.ppdb.update({
          where: { id: existingPpdb.id },
          data: { active: true }
        });
      } else {
        let tahunAjaran = await prisma.tahunAjaran.findFirst({
          where: { sekolah_id: sekolah.id }
        });

        if (!tahunAjaran) {
          console.log(`No TahunAjaran for ${sekolah.name}. Creating one...`);
          const yr = new Date().getFullYear();
          tahunAjaran = await prisma.tahunAjaran.create({
            data: {
              sekolah_id: sekolah.id,
              name: `${yr}/${yr+1}`,
              start_date: new Date(`${yr}-07-01`),
              end_date: new Date(`${yr+1}-06-30`),
            }
          });
        }

        const now = new Date();
        const start = new Date(now);
        start.setDate(start.getDate() - 5);
        const end = new Date(now);
        end.setDate(end.getDate() + 30);

        activePpdb = await prisma.ppdb.create({
          data: {
            sekolah_id: sekolah.id,
            tahun_ajaran_id: tahunAjaran.id,
            name: 'PPDB 2025/2026',
            active: true,
            start_date: start,
            end_date: end,
          }
        });
      }
    }

    // Ensure only this one is active
    await prisma.ppdb.updateMany({
      where: {
        sekolah_id: sekolah.id,
        id: { not: activePpdb.id },
        active: true
      },
      data: { active: false }
    });

    // Ensure dates are open
    const now = new Date();
    const start = new Date(now);
    start.setDate(start.getDate() - 5);
    const end = new Date(now);
    end.setDate(end.getDate() + 30);

    await prisma.ppdb.update({
      where: { id: activePpdb.id },
      data: {
        start_date: start,
        end_date: end,
        active: true
      }
    });
  }
  console.log('All schools updated with exactly one active and open PPDB.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
