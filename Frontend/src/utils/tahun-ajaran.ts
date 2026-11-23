import type { TahunAjaranOption } from '@/service/sekolah/tahun_ajaran';

export type { TahunAjaranOption };

export const getTahunAjaranLabel = (
  option: Pick<TahunAjaranOption, 'name' | 'active'>,
): string => {
  const name = option.name?.trim() || 'Tahun tanpa nama';
  return option.active ? `${name} (Aktif)` : name;
};

export const toTahunAjaranSelectOptions = (
  options: TahunAjaranOption[],
): Array<TahunAjaranOption & { name: string }> =>
  options.map((option) => ({
    ...option,
    name: getTahunAjaranLabel(option),
  }));

export const findUniqueActiveAcademicYear = (
  options: TahunAjaranOption[],
): TahunAjaranOption | null => {
  const active = options.filter((option) => option.active === true);
  return active.length === 1 ? active[0] : null;
};
