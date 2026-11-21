export type AgendaStatus = 'mendatang' | 'berlangsung' | 'selesai';

interface AgendaTimeRange {
  start_date: string | Date;
  end_date?: string | Date | null;
}

export function getAgendaStatus(item: AgendaTimeRange, now: Date): AgendaStatus {
  const start = new Date(item.start_date);
  if (Number.isNaN(start.getTime())) return 'selesai';

  const end = item.end_date ? new Date(item.end_date) : null;
  if (end && !Number.isNaN(end.getTime()) && now.getTime() > end.getTime()) {
    return 'selesai';
  }
  if (now.getTime() < start.getTime()) return 'mendatang';
  return 'berlangsung';
}
