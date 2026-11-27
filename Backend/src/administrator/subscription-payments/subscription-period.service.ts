import { Injectable } from '@nestjs/common';
import { DateTime } from 'luxon';
import { createHash, randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';

export const PLATFORM_TIMEZONE =
  process.env.PLATFORM_TIMEZONE?.trim() || 'Asia/Jakarta';

export function subscriptionRevision(
  sekolah: {
    id: number;
    subscription_start_at: Date | null;
    subscription_end_at: Date | null;
  },
) {
  return createHash('sha256')
    .update(
      [
        sekolah.id,
        sekolah.subscription_start_at?.toISOString() ?? 'null',
        sekolah.subscription_end_at?.toISOString() ?? 'null',
      ].join('|'),
    )
    .digest('hex');
}

@Injectable()
export class SubscriptionPeriodService {
  preview(
    sekolah: {
      id: number;
      subscription_start_at: Date | null;
      subscription_end_at: Date | null;
    },
    durationMonths: number,
    now = new Date(),
  ) {
    return this.calculate(
      sekolah,
      durationMonths,
      now,
      DateTime.fromJSDate(now, { zone: 'utc' })
        .setZone(PLATFORM_TIMEZONE)
        .toJSDate(),
    );
  }

  calculate(
    sekolah: {
      id: number;
      subscription_start_at: Date | null;
      subscription_end_at: Date | null;
    },
    durationMonths: number,
    now: Date,
    effectiveAt: Date,
  ) {
    if (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 120) {
      throw new Error('Durasi langganan harus 1 sampai 120 bulan');
    }

    const end = sekolah.subscription_end_at;
    const isActive = end !== null && end > now;
    const base = isActive ? end : effectiveAt;
    const calendarBase = DateTime.fromJSDate(base, { zone: 'utc' }).setZone(
      PLATFORM_TIMEZONE,
    );
    const resultingEnd = calendarBase.plus({ months: durationMonths }).toUTC();
    if (!resultingEnd.isValid) throw new Error('Perhitungan periode gagal');

    const resultingStart = isActive
      ? sekolah.subscription_start_at ?? effectiveAt
      : effectiveAt;

    return {
      sekolahId: sekolah.id,
      isActive,
      effectiveFrom: base,
      resultingStartAt: resultingStart,
      resultingEndAt: resultingEnd.toJSDate(),
      previousStartAt: sekolah.subscription_start_at,
      previousEndAt: end,
      revision: subscriptionRevision(sekolah),
      durationMonths,
    };
  }

  transactionNumber(now = new Date()) {
    const localDate = DateTime.fromJSDate(now)
      .setZone(PLATFORM_TIMEZONE)
      .toFormat('yyyyMMdd');
    return `SEL-${localDate}-${randomBytes(6).toString('hex').toUpperCase()}`;
  }
}

// Reserved for transaction helpers that need the branded Prisma client type.
export type Tx = Prisma.TransactionClient;
