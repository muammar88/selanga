import { Prisma } from '@prisma/client';

export default async function workTimeSeed(prisma) {
  const schools = await prisma.sekolah.findMany();
  const workDays = await prisma.workDay.findMany();

  if (schools.length === 0 || workDays.length === 0) {
    console.log('Tidak ada sekolah atau hari kerja.');
    return;
  }

  const existingWorkTimes = await prisma.workTime.findMany({
    select: { sekolah_id: true, work_day_id: true },
  });

  const existingMap = new Set(
    existingWorkTimes.map((wt) => `${wt.sekolah_id}-${wt.work_day_id}`),
  );

  const dataToInsert: Prisma.WorkTimeCreateManyInput[] = [];

  for (const school of schools) {
    for (const day of workDays) {
      if ([1, 7].includes(day.id) && [1, 2].includes(school.id)) continue;
      if (!existingMap.has(`${school.id}-${day.id}`)) {
        dataToInsert.push({
          sekolah_id: school.id,
          work_day_id: day.id,
          start_check_in: '08:00',
          start_check_out: '10:30',
          end_check_in: '13:30',
          end_check_out: '16:30',
          created_at: new Date(),
          updated_at: new Date(),
        });
      }
    }
  }

  if (dataToInsert.length > 0) {
    console.log(`Seeding ${dataToInsert.length} data jam kerja baru...`);
    await prisma.workTime.createMany({
      data: dataToInsert,
    });
  } else {
    console.log(
      'Semua sekolah sudah memiliki data jam kerja untuk semua hari.',
    );
  }
}
