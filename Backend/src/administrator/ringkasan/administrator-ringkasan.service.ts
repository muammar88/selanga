import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { PrismaService } from 'src/prisma/prisma.service';
import { FindRingkasanDto } from './dto/find-ringkasan.dto';

const PLATFORM_TIMEZONE =
  process.env.PLATFORM_TIMEZONE?.trim() || 'Asia/Jakarta';

export function classifyAttentionStatus(
  end: DateTime,
  now: DateTime,
): 'due_today' | 'due_soon' | 'expired' {
  if (end.toMillis() <= now.toMillis()) return 'expired';
  const remainingCalendarDays = Math.round(
    end.startOf('day').diff(now.startOf('day'), 'days').days,
  );
  return remainingCalendarDays <= 0 ? 'due_today' : 'due_soon';
}

@Injectable()
export class AdministratorRingkasanService {
  constructor(private readonly prisma: PrismaService) {}

  async get(query: FindRingkasanDto, now = new Date()) {
    const local = DateTime.fromJSDate(now).setZone(PLATFORM_TIMEZONE);
    const dueFrom = local.startOf('month').toUTC().toJSDate();
    const dueUntil = local.plus({ months: 1 }).startOf('month').toUTC().toJSDate();
    const firstBucket = local.minus({ months: 5 }).startOf('month');
    const bucketStart = firstBucket.toUTC().toJSDate();

    const dueWhere: Prisma.SekolahWhereInput = {
      subscription_end_at: { gt: now, lt: dueUntil },
    };
    const expiredWhere: Prisma.SekolahWhereInput = {
      subscription_end_at: { lte: now },
    };

    return this.prisma.$transaction(
      async (tx) => {
        const [
          totalSchools,
          activeSubscriptions,
          expiredSubscriptions,
          unsetSubscriptions,
          dueThisMonth,
          attentionRows,
          attentionTotal,
          recentSchools,
          registrationRows,
        ] = await Promise.all([
          tx.sekolah.count(),
          tx.sekolah.count({ where: { subscription_end_at: { gt: now } } }),
          tx.sekolah.count({ where: expiredWhere }),
          tx.sekolah.count({ where: { subscription_end_at: null } }),
          tx.sekolah.count({ where: dueWhere }),
          tx.sekolah.findMany({
            where: query.attention === 'expired' ? expiredWhere : dueWhere,
            select: {
              id: true,
              uuid: true,
              name: true,
              kabupaten_kota: true,
              subscription_end_at: true,
            },
            orderBy:
              query.attention === 'expired'
                ? [{ subscription_end_at: 'desc' }, { id: 'asc' }]
                : [{ subscription_end_at: 'asc' }, { id: 'asc' }],
            skip: (query.page - 1) * query.limit,
            take: query.limit,
          }),
          tx.sekolah.count({
            where: query.attention === 'expired' ? expiredWhere : dueWhere,
          }),
          tx.sekolah.findMany({
            select: {
              id: true,
              uuid: true,
              name: true,
              kabupaten_kota: true,
              created_at: true,
            },
            orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
            take: 5,
          }),
          tx.$queryRaw<Array<{ month: string; count: number }>>`
            SELECT to_char(
                     (("created_at" AT TIME ZONE 'UTC') AT TIME ZONE ${PLATFORM_TIMEZONE}),
                     'YYYY-MM'
                   ) AS "month",
                   COUNT(*)::int AS "count"
            FROM "Sekolah"
            WHERE "created_at" >= ${bucketStart}
              AND "created_at" <= ${now}
            GROUP BY 1
            ORDER BY 1
          `,
        ]);

        const byMonth = new Map(
          registrationRows.map((row) => [row.month, Number(row.count)]),
        );
        const registrationsByMonth = Array.from({ length: 6 }, (_, index) => {
          const month = firstBucket.plus({ months: index }).toFormat('yyyy-MM');
          return { month, count: byMonth.get(month) ?? 0 };
        });

        return {
          data: {
            asOf: now.toISOString(),
            timezone: PLATFORM_TIMEZONE,
            duePeriod: {
              from: dueFrom.toISOString(),
              untilExclusive: dueUntil.toISOString(),
            },
            metrics: {
              totalSchools,
              activeSubscriptions,
              dueThisMonth,
              expiredSubscriptions,
              unsetSubscriptions,
            },
            attention: {
              mode: query.attention,
              page: query.page,
              limit: query.limit,
              total: attentionTotal,
              items: attentionRows.map((school) =>
                this.toAttentionItem(school, local),
              ),
            },
            registrationsByMonth,
            recentSchools: recentSchools.map((school) => ({
              id: school.id,
              uuid: school.uuid,
              name: school.name,
              region: school.kabupaten_kota,
              createdAt: school.created_at.toISOString(),
            })),
          },
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  private toAttentionItem(
    school: {
      id: number;
      uuid: string;
      name: string | null;
      kabupaten_kota: string | null;
      subscription_end_at: Date | null;
    },
    localNow: DateTime,
  ) {
    const end = DateTime.fromJSDate(school.subscription_end_at!)
      .setZone(PLATFORM_TIMEZONE);
    const remainingCalendarDays = Math.round(
      end.startOf('day').diff(localNow.startOf('day'), 'days').days,
    );
    const status = classifyAttentionStatus(end, localNow);
    return {
      id: school.id,
      uuid: school.uuid,
      name: school.name,
      region: school.kabupaten_kota,
      subscriptionEndAt: school.subscription_end_at!.toISOString(),
      status,
      remainingCalendarDays,
    };
  }
}
