import {
  BadRequestException,
} from '@nestjs/common';
import {
  getSchoolDateString,
  parseSchoolDate,
  toSchoolDateOnly,
} from './school-timezone';

export type MonthRange = {
  month: string;
  start: Date;
  end: Date;
  startDate: string;
  endDate: string;
};

export const resolveMonthRange = (
  requestedMonth: string | undefined,
  timezone: string,
  now: Date = new Date(),
): MonthRange => {
  const fallbackMonth = getSchoolDateString(now, timezone).slice(0, 7);
  const month = requestedMonth ?? fallbackMonth;
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) {
    throw new BadRequestException('Bulan harus menggunakan format YYYY-MM');
  }

  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  if (year < 1900 || year > 9999 || monthNumber < 1 || monthNumber > 12) {
    throw new BadRequestException('Bulan tidak valid');
  }

  const startDate = `${month}-01`;
  parseSchoolDate(startDate);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const endDate = `${month}-${String(lastDay).padStart(2, '0')}`;

  return {
    month,
    startDate,
    endDate,
    start: toSchoolDateOnly(startDate),
    end: toSchoolDateOnly(endDate),
  };
};
