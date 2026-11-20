import { PrismaClient } from '@prisma/client';

export default async function agendaSeed(prisma: any) {
  const allSekolah = await prisma.sekolah.findMany();

  for (const sekolah of allSekolah) {
    const now = new Date();
    const nextMonth = new Date();
    nextMonth.setMonth(now.getMonth() + 1);

    // Get tags for the school
    const tags = await prisma.tag.findMany({
      where: { sekolah_id: sekolah.id },
    });

    const getTagId = (name: string) => tags.find((t: any) => t.name === name)?.id;

    const agendaData = [
      {
        title: 'Penerimaan Raport Semester Ganjil',
        description:
          'Orang tua/wali murid diundang untuk mengambil raport hasil belajar siswa selama semester ganjil.',
        start_date: new Date(now.getFullYear(), now.getMonth(), 20, 8, 0),
        end_date: new Date(now.getFullYear(), now.getMonth(), 20, 12, 0),
        is_all_day: false,
        is_active: true,
        tagNames: ['Pengumuman', 'Kegiatan'],
      },
      {
        title: 'Libur Semester Ganjil',
        description:
          'Seluruh siswa diliburkan setelah pembagian raport semester ganjil.',
        start_date: new Date(now.getFullYear(), now.getMonth(), 21),
        end_date: new Date(now.getFullYear(), now.getMonth(), 31),
        is_all_day: true,
        is_active: true,
        tagNames: ['Pengumuman'],
      },
      {
        title: 'Workshop Pengenalan AI untuk Siswa',
        description:
          'Kegiatan workshop untuk memperkenalkan pemanfaatan AI secara bijak dalam proses belajar.',
        start_date: new Date(
          nextMonth.getFullYear(),
          nextMonth.getMonth(),
          5,
          9,
          0,
        ),
        end_date: new Date(
          nextMonth.getFullYear(),
          nextMonth.getMonth(),
          5,
          15,
          0,
        ),
        is_all_day: false,
        is_active: true,
        tagNames: ['Kegiatan', 'Pendidikan'],
      },
      {
        title: 'Rapat Persiapan PPDB 2025',
        description:
          'Rapat internal panitia PPDB untuk membahas teknis pendaftaran siswa baru.',
        start_date: new Date(
          nextMonth.getFullYear(),
          nextMonth.getMonth(),
          10,
          10,
          0,
        ),
        end_date: new Date(
          nextMonth.getFullYear(),
          nextMonth.getMonth(),
          10,
          12,
          0,
        ),
        is_all_day: false,
        is_active: true,
        tagNames: ['Kegiatan'],
      },
    ];

    for (const a of agendaData) {
      const { tagNames, ...rest } = a;
      const existingAgenda = await prisma.agenda.findFirst({
        where: { title: a.title, sekolah_id: sekolah.id },
      });

      if (!existingAgenda) {
        await prisma.agenda.create({
          data: {
            ...rest,
            sekolah_id: sekolah.id,
            agenda_tags: {
              create: tagNames
                .map((name) => {
                  const tagId = getTagId(name);
                  return tagId ? { tag_id: tagId } : null;
                })
                .filter(Boolean) as any,
            },
          },
        });
      }
    }
  }
}
