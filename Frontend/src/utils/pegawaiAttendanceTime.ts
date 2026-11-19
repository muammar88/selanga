import api from '@/service/api_pegawai';

type SchoolClock = {
  timezone: string;
  date: string;
  time: string;
  instant: string;
};

const formatTimeInTimezone = (instant: Date, timezone: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);

export const getPegawaiAttendanceTime = async () => {
  const response = await api.get('/pegawai/waktu-sekolah');
  const clock = response.data?.data as SchoolClock | undefined;

  if (!clock?.date || !clock.time || !clock.timezone || !clock.instant) {
    throw new Error('Waktu sekolah tidak tersedia');
  }

  const checkOutInstant = new Date(new Date(clock.instant).getTime() + 8 * 60 * 60 * 1000);

  return {
    date_presensi: clock.date,
    check_in_time: clock.time,
    check_out_time: formatTimeInTimezone(checkOutInstant, clock.timezone),
  };
};
