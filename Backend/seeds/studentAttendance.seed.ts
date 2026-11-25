import {
  Day,
  Gender,
  Prisma,
  PrismaClient,
  StatusAktif,
  StatusPegawai,
  StatusPresensiSiswa,
  StatusSiswa,
} from '@prisma/client';
import bcrypt from 'bcrypt';
import {
  DEFAULT_SCHOOL_TIMEZONE,
  formatDateOnly,
  getSchoolDateString,
  getSchoolWeekdayIndex,
  getSchoolWeekdayName,
  isSupportedSchoolTimezone,
  normalizeWorkDayName,
  schoolDateTimeToInstant,
  toSchoolDateOnly,
} from '../src/sekolah/common/time/school-timezone';
import { normalizeJadwalAbsensiUmumName } from '../src/sekolah/jadwal_absensi_umum/jadwal-absensi-umum.normalization';
import { normalizeJenisAbsensiUmumName } from '../src/sekolah/jenis_absensi_umum/jenis-absensi-umum.normalization';

export const TARGET_SCHOOL_UUID = '550e8400-e29b-41d4-a716-446655440000';
export const TARGET_SCHOOL_NAME = 'SMAN 9 ABDYA';
export const DEMO_TEACHER_USERNAME = 'demo.sman9.guru';
export const DEMO_STUDENT_COUNT = 30;
export const DEMO_CLASS_SIZE = 15;
export const DEMO_HISTORY_DAYS = 30;

const DEMO_TEACHER_PASSWORD = 'DemoSman9Absensi123!';
const DEMO_GROUP_NAME = 'Guru Demo Absensi SMAN 9';
const DEMO_PARENT_PREFIX = 'Wali Demo SMAN 9';
const DEMO_STUDENT_PREFIX = 'Siswa Demo SMAN 9';
const DEMO_NIS_PREFIX = 'DEMO-SMAN9';
const DEMO_QR_PREFIX = '04300000-0000-4000-8000-';
const MAX_DEMO_CONTEXT_CANDIDATES = 20;

const DEMO_SUBJECT_NAMES = [
  'Matematika',
  'Bahasa Indonesia',
  'IPA Terpadu',
] as const;

const DEMO_CLASS_NAMES = ['XI MIPA DEMO 1', 'XI MIPA DEMO 2'] as const;
const DEMO_GENERAL_TYPES = [
  {
    name: 'Kedatangan Pagi',
    description: 'Absensi umum kedatangan siswa sebelum pembelajaran.',
    startTime: '07:00',
    endTime: '07:30',
    toleranceMinutes: 10,
  },
  {
    name: 'Kegiatan Pagi',
    description: 'Absensi umum kegiatan pembiasaan pagi sekolah.',
    startTime: '07:30',
    endTime: '08:00',
    toleranceMinutes: 5,
  },
] as const;

type Transaction = Prisma.TransactionClient;

type SchoolDate = {
  date: string;
  dateOnly: Date;
  weekdayIndex: number;
  weekday: Day;
};

type SubjectSchedulePlan = {
  classIndex: number;
  subjectIndex: number;
  day: Day;
  startTime: string;
  endTime: string;
};

export type StudentAttendanceSeedResult = {
  schoolId: number;
  academicYearId: number;
  teacherId: number;
  classCount: number;
  studentCount: number;
  subjectScheduleCount: number;
  generalTypeCount: number;
  generalScheduleCount: number;
  generalScheduleDayCount: number;
  subjectAttendanceCount: number;
  generalAttendanceCount: number;
};

export type StudentAttendanceSeedOptions = {
  now?: Date;
};

const SUBJECT_SCHEDULE_PLANS: SubjectSchedulePlan[] = [
  {
    classIndex: 0,
    subjectIndex: 0,
    day: Day.senin,
    startTime: '08:00',
    endTime: '09:30',
  },
  {
    classIndex: 1,
    subjectIndex: 0,
    day: Day.senin,
    startTime: '10:00',
    endTime: '11:30',
  },
  {
    classIndex: 0,
    subjectIndex: 1,
    day: Day.selasa,
    startTime: '08:00',
    endTime: '09:30',
  },
  {
    classIndex: 1,
    subjectIndex: 1,
    day: Day.selasa,
    startTime: '10:00',
    endTime: '11:30',
  },
  {
    classIndex: 0,
    subjectIndex: 2,
    day: Day.rabu,
    startTime: '08:00',
    endTime: '09:30',
  },
  {
    classIndex: 1,
    subjectIndex: 2,
    day: Day.rabu,
    startTime: '10:00',
    endTime: '11:30',
  },
  {
    classIndex: 0,
    subjectIndex: 0,
    day: Day.kamis,
    startTime: '08:00',
    endTime: '09:30',
  },
  {
    classIndex: 1,
    subjectIndex: 1,
    day: Day.kamis,
    startTime: '10:00',
    endTime: '11:30',
  },
  {
    classIndex: 0,
    subjectIndex: 2,
    day: Day.jumat,
    startTime: '07:30',
    endTime: '09:00',
  },
  {
    classIndex: 1,
    subjectIndex: 0,
    day: Day.jumat,
    startTime: '09:15',
    endTime: '10:45',
  },
];

const SUBJECT_STATUS_PATTERN: StatusPresensiSiswa[] = [
  StatusPresensiSiswa.HADIR,
  StatusPresensiSiswa.HADIR,
  StatusPresensiSiswa.HADIR,
  StatusPresensiSiswa.HADIR,
  StatusPresensiSiswa.IZIN,
  StatusPresensiSiswa.HADIR,
  StatusPresensiSiswa.SAKIT,
  StatusPresensiSiswa.HADIR,
  StatusPresensiSiswa.ALPHA,
  StatusPresensiSiswa.HADIR,
];

export function stableDemoHash(...parts: string[]): number {
  let hash = 2_166_136_261;
  for (const character of parts.join('|')) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}

export function subjectDemoDecision(input: {
  date: string;
  scheduleKey: string;
  studentNis: string;
}) {
  const hash = stableDemoHash(input.date, input.scheduleKey, input.studentNis);
  return {
    omit: hash % 11 === 0,
    status: SUBJECT_STATUS_PATTERN[hash % SUBJECT_STATUS_PATTERN.length],
    scanMinuteOffset: -10 + ((hash >>> 8) % 6),
  };
}

export function generalDemoDecision(input: {
  date: string;
  generalType: string;
  studentNis: string;
}) {
  const hash = stableDemoHash(input.date, input.generalType, input.studentNis);
  return {
    omit: hash % 13 === 0,
    scanMinuteOffset: 2 + ((hash >>> 8) % 8),
  };
}

export async function resolveTargetSchool(tx: Prisma.TransactionClient) {
  const school = await tx.sekolah.findUnique({
    where: { uuid: TARGET_SCHOOL_UUID },
    select: {
      id: true,
      name: true,
      timezone: true,
    },
  });
  if (!school) {
    throw new Error(
      `Seed absensi SMAN 9 dibatalkan: sekolah UUID ${TARGET_SCHOOL_UUID} tidak ditemukan.`,
    );
  }
  return school;
}

function targetDay(weekdayIndex: number): Day {
  const name = normalizeWorkDayName(getSchoolWeekdayName(weekdayIndex)) as Day;
  return name;
}

function isWeekday(weekday: Day): boolean {
  return weekday !== Day.sabtu && weekday !== Day.minggu;
}

function isDateInRange(date: string, start: Date, end: Date): boolean {
  const value = formatDateOnly(toSchoolDateOnly(date));
  return value >= formatDateOnly(start) && value <= formatDateOnly(end);
}

export function buildSchoolDates({
  now,
  timezone,
  academicYear,
}: {
  now: Date;
  timezone: string;
  academicYear: { start_date: Date; end_date: Date };
}): SchoolDate[] {
  const today = toSchoolDateOnly(getSchoolDateString(now, timezone));
  const dates: SchoolDate[] = [];

  for (let offset = DEMO_HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
    const dateOnly = new Date(today.getTime() - offset * 86_400_000);
    const date = formatDateOnly(dateOnly);
    if (!isDateInRange(date, academicYear.start_date, academicYear.end_date)) {
      continue;
    }
    const weekdayIndex = getSchoolWeekdayIndex(date, timezone);
    const weekday = targetDay(weekdayIndex);
    if (!isWeekday(weekday)) continue;
    dates.push({ date, dateOnly, weekdayIndex, weekday });
  }

  return dates;
}

export function demoStudentIdentity(index: number) {
  const sequence = String(index + 1).padStart(2, '0');
  return {
    index,
    name: `${DEMO_STUDENT_PREFIX} ${sequence}`,
    nis: `${DEMO_NIS_PREFIX}-${String(index + 1).padStart(3, '0')}`,
    qrToken: `${DEMO_QR_PREFIX}${String(index + 1).padStart(12, '0')}`,
    gender: index % 2 === 0 ? Gender.laki_laki : Gender.perempuan,
  };
}

function holidayMatches(
  date: SchoolDate,
  annualHolidays: Array<{ day: number; month: number }>,
  oneTimeHolidays: Array<{ holiday: Date }>,
) {
  const utc = date.dateOnly;
  const annual = annualHolidays.some(
    (holiday) =>
      holiday.day === utc.getUTCDate() &&
      holiday.month === utc.getUTCMonth() + 1,
  );
  const oneTime = oneTimeHolidays.some(
    (holiday) => formatDateOnly(holiday.holiday) === date.date,
  );
  return annual || oneTime;
}

async function resolveAcademicYear(
  tx: Transaction,
  sekolahId: number,
  today: string,
) {
  const activeYears = await tx.tahunAjaran.findMany({
    where: { sekolah_id: sekolahId, active: true },
    orderBy: { id: 'asc' },
    take: 2,
    select: {
      id: true,
      name: true,
      start_date: true,
      end_date: true,
      active: true,
    },
  });
  if (activeYears.length > 1) {
    throw new Error(
      'Seed absensi SMAN 9 dibatalkan: terdapat lebih dari satu tahun ajaran aktif.',
    );
  }

  const todayDate = toSchoolDateOnly(today);
  const active = activeYears[0];
  if (active) {
    if (todayDate < active.start_date || todayDate > active.end_date) {
      throw new Error(
        'Seed absensi SMAN 9 dibatalkan: tahun ajaran aktif tidak mencakup tanggal sekolah hari ini.',
      );
    }
    return active;
  }

  const matchingYears = await tx.tahunAjaran.findMany({
    where: {
      sekolah_id: sekolahId,
      start_date: { lte: todayDate },
      end_date: { gte: todayDate },
    },
    orderBy: { id: 'asc' },
    take: 2,
    select: {
      id: true,
      name: true,
      start_date: true,
      end_date: true,
      active: true,
    },
  });
  if (matchingYears.length > 1) {
    throw new Error(
      'Seed absensi SMAN 9 dibatalkan: lebih dari satu tahun ajaran mencakup tanggal hari ini.',
    );
  }
  if (matchingYears.length === 1) {
    throw new Error(
      'Seed absensi SMAN 9 dibatalkan: tahun ajaran yang mencakup hari ini tidak aktif. Seed tidak mengubah status tahun ajaran existing.',
    );
  }

  const year =
    todayDate.getUTCMonth() + 1 >= 7
      ? todayDate.getUTCFullYear()
      : todayDate.getUTCFullYear() - 1;
  return tx.tahunAjaran.create({
    data: {
      sekolah_id: sekolahId,
      name: `Tahun Ajaran ${year}/${year + 1}`,
      start_date: new Date(Date.UTC(year, 6, 1)),
      end_date: new Date(Date.UTC(year + 1, 5, 30)),
      active: true,
    },
    select: {
      id: true,
      name: true,
      start_date: true,
      end_date: true,
      active: true,
    },
  });
}

async function ensureTeacher(tx: Transaction, sekolahId: number) {
  const jabatan =
    (await tx.jabatanSekolah.findFirst({
      where: { sekolah_id: sekolahId, name: 'Guru' },
      select: { id: true },
    })) ??
    (await tx.jabatanSekolah.create({
      data: { sekolah_id: sekolahId, name: 'Guru' },
      select: { id: true },
    }));

  const existing = await tx.pegawai.findFirst({
    where: {
      sekolah_id: sekolahId,
      username: DEMO_TEACHER_USERNAME,
    },
    select: { id: true, password: true },
  });
  if (existing) {
    return tx.pegawai.update({
      where: { id: existing.id },
      data: {
        name: 'Guru Demo SMAN 9',
        nip: 'DEMO-SMAN9-GURU',
        jabatan_id: jabatan.id,
        gender: Gender.laki_laki,
        status_pegawai: StatusPegawai.pns,
        status_aktif: StatusAktif.aktif,
      },
      select: { id: true, username: true, name: true },
    });
  }

  return tx.pegawai.create({
    data: {
      sekolah_id: sekolahId,
      name: 'Guru Demo SMAN 9',
      nip: 'DEMO-SMAN9-GURU',
      jabatan_id: jabatan.id,
      gender: Gender.laki_laki,
      status_pegawai: StatusPegawai.pns,
      status_aktif: StatusAktif.aktif,
      username: DEMO_TEACHER_USERNAME,
      password: await bcrypt.hash(DEMO_TEACHER_PASSWORD, 10),
    },
    select: { id: true, username: true, name: true },
  });
}

async function ensureTeacherAccess(
  tx: Transaction,
  sekolahId: number,
  pegawaiId: number,
) {
  const submenus = await tx.submenu.findMany({
    where: {
      path: {
        in: ['absensi_siswa', 'daftar_siswa', 'akademik'],
      },
    },
    select: { id: true, menu_id: true },
  });
  const tabs = await tx.tab.findMany({
    where: {
      path: {
        in: [
          'riwayat_absensi_siswa',
          'riwayat_absensi_mata_pelajaran',
          'jenis_absensi_umum',
          'jadwal_absensi_umum',
          'daftar_siswa',
          'daftar_kelas',
          'jadwal_mata_pelajaran',
          'tahun_ajaran',
        ],
      },
    },
    select: { id: true },
  });
  const access = {
    menus: [...new Set(submenus.map((item) => item.menu_id))],
    submenus: submenus.map((item) => item.id),
    tabs: tabs.map((item) => item.id),
  };

  const existingGroup = await tx.groupSekolah.findFirst({
    where: { sekolah_id: sekolahId, name: DEMO_GROUP_NAME },
    select: { id: true },
  });
  const group = existingGroup
    ? await tx.groupSekolah.update({
        where: { id: existingGroup.id },
        data: { access },
        select: { id: true },
      })
    : await tx.groupSekolah.create({
        data: { sekolah_id: sekolahId, name: DEMO_GROUP_NAME, access },
        select: { id: true },
      });

  const user = await tx.userSekolah.findFirst({
    where: { sekolah_id: sekolahId, pegawai_id: pegawaiId },
    select: { id: true },
  });
  if (user) {
    await tx.userSekolah.update({
      where: { id: user.id },
      data: { group_id: group.id, access: Prisma.JsonNull },
    });
  } else {
    await tx.userSekolah.create({
      data: {
        sekolah_id: sekolahId,
        pegawai_id: pegawaiId,
        group_id: group.id,
      },
    });
  }
}

async function ensureClasses(tx: Transaction, sekolahId: number) {
  const stream =
    (await tx.stream.findFirst({
      where: { sekolah_id: sekolahId, name: 'IPA' },
      select: { id: true },
    })) ??
    (await tx.stream.create({
      data: { sekolah_id: sekolahId, name: 'IPA' },
      select: { id: true },
    }));

  const classes: Array<{ id: number; name: string | null }> = [];
  for (const name of DEMO_CLASS_NAMES) {
    const existing = await tx.kelas.findFirst({
      where: { sekolah_id: sekolahId, name },
      select: { id: true, name: true },
    });
    classes.push(
      existing ??
        (await tx.kelas.create({
          data: {
            sekolah_id: sekolahId,
            stream_id: stream.id,
            level: 11,
            name,
          },
          select: { id: true, name: true },
        })),
    );
  }
  return classes;
}

async function ensureSubjectsAndRooms(tx: Transaction, sekolahId: number) {
  const subjects: Array<{ id: number; name: string | null }> = [];
  for (const name of DEMO_SUBJECT_NAMES) {
    const existing = await tx.subject.findFirst({
      where: { sekolah_id: sekolahId, name },
      select: { id: true, name: true },
    });
    subjects.push(
      existing ??
        (await tx.subject.create({
          data: { sekolah_id: sekolahId, name },
          select: { id: true, name: true },
        })),
    );
  }

  const rooms: Array<{ id: number; name: string | null }> = [];
  for (const name of ['Ruang Demo SMAN 9 A', 'Ruang Demo SMAN 9 B']) {
    const existing = await tx.room.findFirst({
      where: { sekolah_id: sekolahId, name },
      select: { id: true, name: true },
    });
    rooms.push(
      existing ??
        (await tx.room.create({
          data: { sekolah_id: sekolahId, name },
          select: { id: true, name: true },
        })),
    );
  }

  return { subjects, rooms };
}

async function ensureStudents(
  tx: Transaction,
  sekolahId: number,
  academicYearId: number,
  classes: Array<{ id: number; name: string | null }>,
) {
  const students: Array<{
    id: number;
    name: string;
    nis: string;
    classId: number;
    className: string | null;
  }> = [];

  for (let index = 0; index < DEMO_STUDENT_COUNT; index += 1) {
    const identity = demoStudentIdentity(index);
    const classIndex = Math.floor(index / DEMO_CLASS_SIZE);
    const kelas = classes[classIndex];
    const parentName = `${DEMO_PARENT_PREFIX} ${String(index + 1).padStart(2, '0')}`;
    const parent =
      (await tx.parent.findFirst({
        where: { sekolah_id: sekolahId, name: parentName },
        select: { id: true },
      })) ??
      (await tx.parent.create({
        data: {
          sekolah_id: sekolahId,
          name: parentName,
          gender: identity.gender,
          telegram: `demo-sman9-wali-${String(index + 1).padStart(2, '0')}`,
        },
        select: { id: true },
      }));
    const existing = await tx.siswa.findFirst({
      where: { sekolah_id: sekolahId, nis: identity.nis },
      select: { id: true, qr_token: true },
    });
    const student = existing
      ? await tx.siswa.update({
          where: { id: existing.id },
          data: {
            parent_id: parent.id,
            kelas_id: kelas.id,
            tahun_ajaran_id: academicYearId,
            name: identity.name,
            gender: identity.gender,
            level: 11,
            status: StatusSiswa.aktif,
            qr_token: existing.qr_token ?? identity.qrToken,
          },
          select: { id: true, name: true },
        })
      : await tx.siswa.create({
          data: {
            sekolah_id: sekolahId,
            parent_id: parent.id,
            kelas_id: kelas.id,
            tahun_ajaran_id: academicYearId,
            name: identity.name,
            nis: identity.nis,
            qr_token: identity.qrToken,
            gender: identity.gender,
            level: 11,
            status: StatusSiswa.aktif,
          },
          select: { id: true, name: true },
        });
    students.push({
      id: student.id,
      name: student.name,
      nis: identity.nis,
      classId: kelas.id,
      className: kelas.name,
    });
  }

  return students;
}

async function ensureSubjectSchedules(
  tx: Transaction,
  sekolahId: number,
  academicYearId: number,
  teacherId: number,
  classes: Array<{ id: number }>,
  subjects: Array<{ id: number }>,
  rooms: Array<{ id: number }>,
) {
  const schedules: Array<
    SubjectSchedulePlan & {
      id: number;
      classId: number;
      subjectId: number;
    }
  > = [];

  for (const plan of SUBJECT_SCHEDULE_PLANS) {
    const kelas = classes[plan.classIndex];
    const subject = subjects[plan.subjectIndex];
    const room = rooms[plan.classIndex];
    const existing = await tx.subjectSchedule.findFirst({
      where: {
        sekolah_id: sekolahId,
        tahun_ajaran_id: academicYearId,
        pegawai_id: teacherId,
        kelas_id: kelas.id,
        subject_id: subject.id,
        day: plan.day,
        start_time: plan.startTime,
      },
      select: { id: true },
    });
    const schedule =
      existing ??
      (await tx.subjectSchedule.create({
        data: {
          sekolah_id: sekolahId,
          tahun_ajaran_id: academicYearId,
          subject_id: subject.id,
          pegawai_id: teacherId,
          kelas_id: kelas.id,
          room_id: room.id,
          day: plan.day,
          start_time: plan.startTime,
          end_time: plan.endTime,
        },
        select: { id: true },
      }));
    schedules.push({
      ...plan,
      id: schedule.id,
      classId: kelas.id,
      subjectId: subject.id,
    });
  }

  return schedules;
}

async function ensureGeneralAttendance(tx: Transaction, sekolahId: number) {
  const types: Array<{ id: number; name: string }> = [];
  for (const definition of DEMO_GENERAL_TYPES) {
    types.push(await ensureActiveGeneralType(tx, sekolahId, definition.name));
  }

  const schedules: Array<{
    id: number;
    groupId: number;
    typeIndex: number;
    dayOfWeek: number;
    startTime: string;
  }> = [];
  for (const [typeIndex, definition] of DEMO_GENERAL_TYPES.entries()) {
    const weeklySchedules = await ensureActiveGeneralSchedules(tx, {
      sekolahId,
      typeId: types[typeIndex].id,
      definition,
    });
    for (const schedule of weeklySchedules) {
      schedules.push({
        ...schedule,
        typeIndex,
        startTime: definition.startTime,
      });
    }
  }
  return { types, schedules };
}

function candidateContextName(baseName: string, attempt: number): string {
  return attempt === 0
    ? `${baseName} Demo SMAN 9`
    : `${baseName} Demo SMAN 9 ${attempt + 1}`;
}

async function ensureActiveGeneralType(
  tx: Transaction,
  sekolahId: number,
  requestedName: string,
): Promise<{ id: number; name: string }> {
  const name = normalizeJenisAbsensiUmumName(requestedName);
  const nameNormalized = name.toLowerCase();
  const existing = await tx.jenisAbsensiUmum.findFirst({
    where: { sekolah_id: sekolahId, name_normalized: nameNormalized },
    select: { id: true, name: true, is_active: true },
  });
  if (existing?.is_active) {
    return { id: existing.id, name: existing.name };
  }

  for (let attempt = 0; attempt < MAX_DEMO_CONTEXT_CANDIDATES; attempt++) {
    const candidateName = candidateContextName(name, attempt);
    const candidateNormalized = candidateName.toLowerCase();
    const candidate = await tx.jenisAbsensiUmum.findFirst({
      where: {
        sekolah_id: sekolahId,
        name_normalized: candidateNormalized,
      },
      select: { id: true, name: true, is_active: true },
    });
    if (candidate?.is_active) {
      return { id: candidate.id, name: candidate.name };
    }
    if (!candidate) {
      return tx.jenisAbsensiUmum.create({
        data: {
          sekolah_id: sekolahId,
          name: candidateName,
          name_normalized: candidateNormalized,
          description: `Konteks absensi demo untuk ${name}.`,
          is_active: true,
        },
        select: { id: true, name: true },
      });
    }
  }

  throw new Error(
    `Seed absensi SMAN 9 dibatalkan: tidak ada jenis umum aktif untuk ${name} dan seluruh kandidat demo nonaktif.`,
  );
}

async function ensureActiveGeneralSchedules(
  tx: Transaction,
  input: {
    sekolahId: number;
    typeId: number;
    definition: (typeof DEMO_GENERAL_TYPES)[number];
  },
): Promise<Array<{ id: number; groupId: number; dayOfWeek: number }>> {
  const days = [1, 2, 3, 4, 5];
  const names = [
    input.definition.name,
    ...Array.from({ length: MAX_DEMO_CONTEXT_CANDIDATES }, (_, attempt) =>
      candidateContextName(input.definition.name, attempt),
    ),
  ];

  for (const requestedName of names) {
    const name = normalizeJadwalAbsensiUmumName(requestedName);
    const nameNormalized = name.toLowerCase();
    const existing = await tx.jadwalAbsensiUmum.findMany({
      where: {
        sekolah_id: input.sekolahId,
        jenis_absensi_umum_id: input.typeId,
        day_of_week: { in: days },
        name_normalized: nameNormalized,
        start_time: input.definition.startTime,
        end_time: input.definition.endTime,
      },
      select: { id: true, group_id: true, day_of_week: true, is_active: true },
    });
    // Choose one name for the whole week; an inactive day must not split the
    // demo into a base-name group and a fallback-name group.
    if (existing.some((schedule) => !schedule.is_active)) continue;

    const schedules = existing.map((schedule) => ({
      id: schedule.id,
      groupId: schedule.group_id,
      dayOfWeek: schedule.day_of_week,
    }));
    const existingDays = new Set(
      existing.map((schedule) => schedule.day_of_week),
    );
    const missingDays = days.filter((day) => !existingDays.has(day));
    if (missingDays.length > 0) {
      const shared = {
        jenis_absensi_umum_id: input.typeId,
        name,
        name_normalized: nameNormalized,
        start_time: input.definition.startTime,
        tolerance_minutes: input.definition.toleranceMinutes,
        end_time: input.definition.endTime,
        is_active: true,
      };
      // Reuse a matching group when a previous seed only created some days.
      // Read all its members so different tolerances or weekend settings can
      // never produce mixed settings in one group.
      let groupId: number | undefined;
      for (const candidateId of new Set(existing.map((row) => row.group_id))) {
        const locked = await tx.$queryRaw<Array<{ id: number }>>(Prisma.sql`
          SELECT "id" FROM "JadwalAbsensiUmumGroup"
          WHERE "sekolah_id" = ${input.sekolahId} AND "id" = ${candidateId}
          FOR UPDATE
        `);
        if (locked.length === 0) continue;
        const members = await tx.jadwalAbsensiUmum.findMany({
          where: { sekolah_id: input.sekolahId, group_id: candidateId },
        });
        if (
          members.length > 0 &&
          members.every((member) =>
            Object.entries(shared).every(
              ([key, value]) => member[key] === value,
            ),
          )
        ) {
          groupId = candidateId;
          break;
        }
      }
      if (groupId === undefined) {
        const group = await tx.jadwalAbsensiUmumGroup.create({
          data: { sekolah_id: input.sekolahId },
          select: { id: true },
        });
        groupId = group.id;
      }
      for (const day of missingDays) {
        const created = await tx.jadwalAbsensiUmum.create({
          data: {
            sekolah_id: input.sekolahId,
            group_id: groupId,
            day_of_week: day,
            ...shared,
          },
          select: { id: true },
        });
        schedules.push({ id: created.id, groupId, dayOfWeek: day });
      }
    }
    return schedules.sort((left, right) => left.dayOfWeek - right.dayOfWeek);
  }

  throw new Error(
    `Seed absensi SMAN 9 dibatalkan: tidak ada jadwal umum aktif untuk ${input.definition.name} pada seluruh hari Senin-Jumat.`,
  );
}

function minuteInstant(
  date: string,
  time: string,
  minutes: number,
  timezone: string,
) {
  const [hour, minute] = time.split(':').map(Number);
  const total = hour * 60 + minute + minutes;
  const normalizedHour = Math.floor(total / 60);
  const normalizedMinute = total % 60;
  return schoolDateTimeToInstant(
    date,
    `${String(normalizedHour).padStart(2, '0')}:${String(normalizedMinute).padStart(2, '0')}`,
    timezone,
  );
}

export default async function studentAttendanceSeed(
  prisma: PrismaClient,
  options: StudentAttendanceSeedOptions = {},
): Promise<StudentAttendanceSeedResult> {
  const now = options.now ?? new Date();
  return prisma.$transaction(
    async (tx) => {
      const school = await resolveTargetSchool(tx);
      const timezone = isSupportedSchoolTimezone(school.timezone)
        ? school.timezone
        : DEFAULT_SCHOOL_TIMEZONE;
      const today = getSchoolDateString(now, timezone);
      const academicYear = await resolveAcademicYear(tx, school.id, today);
      const teacher = await ensureTeacher(tx, school.id);
      await ensureTeacherAccess(tx, school.id, teacher.id);
      const classes = await ensureClasses(tx, school.id);
      const { subjects, rooms } = await ensureSubjectsAndRooms(tx, school.id);
      const students = await ensureStudents(
        tx,
        school.id,
        academicYear.id,
        classes,
      );
      const subjectSchedules = await ensureSubjectSchedules(
        tx,
        school.id,
        academicYear.id,
        teacher.id,
        classes,
        subjects,
        rooms,
      );
      const general = await ensureGeneralAttendance(tx, school.id);

      const annualHolidays = await tx.annualHolliday.findMany({
        where: { sekolah_id: school.id },
        select: { day: true, month: true },
      });
      const oneTimeHolidays = await tx.oneTimeHolliday.findMany({
        where: { sekolah_id: school.id },
        select: { holiday: true },
      });
      const schoolDates = buildSchoolDates({
        now,
        timezone,
        academicYear,
      }).filter(
        (date) => !holidayMatches(date, annualHolidays, oneTimeHolidays),
      );

      const studentsByClass = new Map(
        classes.map((kelas) => [
          kelas.id,
          students.filter((student) => student.classId === kelas.id),
        ]),
      );
      const subjectRows: Prisma.PresensiSiswaCreateManyInput[] = [];
      for (const schedule of subjectSchedules) {
        const scheduleKey = [
          classes[schedule.classIndex].name,
          subjects[schedule.subjectIndex].name,
          schedule.day,
          schedule.startTime,
        ].join('|');
        for (const date of schoolDates) {
          if (date.weekday !== schedule.day) continue;
          const classStudents = studentsByClass.get(schedule.classId) ?? [];
          for (const student of classStudents) {
            const decision = subjectDemoDecision({
              date: date.date,
              scheduleKey,
              studentNis: student.nis,
            });
            if (decision.omit) continue;
            const status = decision.status;
            const scanMinutes = decision.scanMinuteOffset;
            const scannedAt = minuteInstant(
              date.date,
              schedule.startTime,
              scanMinutes,
              timezone,
            );
            if (scannedAt.getTime() > now.getTime()) continue;
            subjectRows.push({
              sekolah_id: school.id,
              siswa_id: student.id,
              subject_schedule_id: schedule.id,
              presensi_date: date.dateOnly,
              status,
              note:
                status === StatusPresensiSiswa.IZIN
                  ? 'Izin demo'
                  : status === StatusPresensiSiswa.SAKIT
                    ? 'Sakit demo'
                    : status === StatusPresensiSiswa.ALPHA
                      ? 'Alpa demo'
                      : null,
              scanned_at: scannedAt,
              recorded_by_pegawai_id: teacher.id,
            });
          }
        }
      }

      const generalRows: Prisma.PresensiSiswaUmumCreateManyInput[] = [];
      for (const schedule of general.schedules) {
        const definition = DEMO_GENERAL_TYPES[schedule.typeIndex];
        for (const date of schoolDates) {
          if (date.weekdayIndex !== schedule.dayOfWeek) continue;
          for (const student of students) {
            const decision = generalDemoDecision({
              date: date.date,
              generalType: definition.name,
              studentNis: student.nis,
            });
            if (decision.omit) continue;
            const scannedAt = minuteInstant(
              date.date,
              definition.startTime,
              decision.scanMinuteOffset,
              timezone,
            );
            if (scannedAt.getTime() > now.getTime()) continue;
            generalRows.push({
              sekolah_id: school.id,
              siswa_id: student.id,
              tahun_ajaran_id: academicYear.id,
              jenis_absensi_umum_id: general.types[schedule.typeIndex].id,
              status: StatusPresensiSiswa.HADIR,
              presensi_date: date.dateOnly,
              scanned_at: scannedAt,
              recorded_by_pegawai_id: teacher.id,
              class_name_at_scan: student.className,
              class_snapshot_available: true,
            });
          }
        }
      }

      const subjectResult = await tx.presensiSiswa.createMany({
        data: subjectRows,
        skipDuplicates: true,
      });
      const generalResult = await tx.presensiSiswaUmum.createMany({
        data: generalRows,
        skipDuplicates: true,
      });

      return {
        schoolId: school.id,
        academicYearId: academicYear.id,
        teacherId: teacher.id,
        classCount: classes.length,
        studentCount: students.length,
        subjectScheduleCount: subjectSchedules.length,
        generalTypeCount: general.types.length,
        generalScheduleCount: new Set(
          general.schedules.map((schedule) => schedule.groupId),
        ).size,
        generalScheduleDayCount: general.schedules.length,
        subjectAttendanceCount: subjectResult.count,
        generalAttendanceCount: generalResult.count,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      maxWait: 10_000,
      timeout: 60_000,
    },
  );
}

async function runStandalone() {
  const prisma = new PrismaClient();
  try {
    const result = await studentAttendanceSeed(prisma);
    console.log(
      `[studentAttendanceSeed] SMAN 9 ABDYA: ${result.studentCount} siswa demo, ` +
        `${result.subjectAttendanceCount} presensi mapel baru, ` +
        `${result.generalAttendanceCount} presensi umum baru.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  runStandalone().catch((error: unknown) => {
    console.error(
      '[studentAttendanceSeed] Gagal:',
      error instanceof Error ? error.message : 'Error tidak diketahui',
    );
    process.exitCode = 1;
  });
}
