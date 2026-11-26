import type { SppReceiptMonth } from '@/service/sekolah/pembayaran_spp';

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  januari: 1,
  january: 1,
  feb: 2,
  februari: 2,
  february: 2,
  mar: 3,
  maret: 3,
  march: 3,
  apr: 4,
  april: 4,
  mei: 5,
  may: 5,
  jun: 6,
  juni: 6,
  june: 6,
  jul: 7,
  juli: 7,
  july: 7,
  agu: 8,
  agt: 8,
  agustus: 8,
  august: 8,
  sep: 9,
  september: 9,
  okt: 10,
  oktober: 10,
  october: 10,
  nov: 11,
  november: 11,
  des: 12,
  desember: 12,
  december: 12,
};

function periodOrder(month: string | null, year: string | null) {
  const yearMatch = String(year ?? '').match(/\d{4}/);
  const normalizedMonth = String(month ?? '')
    .trim()
    .toLowerCase();
  const numericMonth = Number.parseInt(normalizedMonth, 10);

  return {
    year: yearMatch ? Number(yearMatch[0]) : Number.MAX_SAFE_INTEGER,
    month:
      Number.isInteger(numericMonth) && numericMonth >= 1 && numericMonth <= 12
        ? numericMonth
        : (MONTH_INDEX[normalizedMonth] ?? 13),
  };
}

export function sortSppMonths(months: readonly SppReceiptMonth[]): SppReceiptMonth[] {
  return [...months].sort((left, right) => {
    const leftOrder = periodOrder(left.billing_month, left.billing_year);
    const rightOrder = periodOrder(right.billing_month, right.billing_year);
    return leftOrder.year - rightOrder.year || leftOrder.month - rightOrder.month;
  });
}

export function formatSppPeriod(month: string | null, year: string | null): string {
  const label = String(month ?? '').trim();
  const yearLabel = String(year ?? '').trim();
  return [label, yearLabel].filter(Boolean).join(' ') || '-';
}

export function formatPaymentMethod(method: string | null | undefined): string {
  const normalized = String(method ?? '')
    .trim()
    .toLowerCase();
  if (normalized === 'cash') return 'Tunai';
  if (normalized === 'transfer') return 'Transfer Bank';
  return method?.trim() || '-';
}

export function formatRupiah(value: number | null | undefined): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value || 0);
}
