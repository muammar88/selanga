import dayjs from 'dayjs';
import 'dayjs/locale/id';

dayjs.locale('id');

/**
 * Formats a date string or Date object into a readable format.
 * @param date - The date to format
 * @param format - The desired format (default: 'DD MMMM YYYY')
 * @returns Formatted date string or '-' if date is empty or invalid
 */
export const formatDate = (
  date: string | Date | null | undefined,
  format = 'DD MMMM YYYY',
): string => {
  if (!date || date === '') return '-';

  const d = dayjs(date);

  if (d.isValid()) {
    return d.format(format);
  }

  return '-';
};

/**
 * Formats a date string or Date object into a full date and time format.
 * @param date - The date to format
 * @returns Formatted date and time string
 */
export const formatDateTime = (date: string | Date | null | undefined): string => {
  return formatDate(date, 'DD MMMM YYYY HH:mm');
};

export default {
  formatDate,
  formatDateTime,
};
