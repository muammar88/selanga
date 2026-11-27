import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { AuditOutcome, AuditScope, Prisma } from '@prisma/client';
import moment from 'moment';
import 'moment/locale/id';
import { DateTime } from 'luxon';
import { sanitizeAuditMetadata } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';

moment.locale('id');
const PLATFORM_TIMEZONE =
  process.env.PLATFORM_TIMEZONE?.trim() || 'Asia/Jakarta';

interface SchoolLogFilters {
  from?: string;
  until?: string;
  action?: string;
  module?: string;
  actor?: string;
  outcome?: AuditOutcome;
}

const SAFE_LOG_SELECT = {
  id: true,
  sekolah_id: true,
  user_id: true,
  scope: true,
  actor_type: true,
  actor_id: true,
  actor_name: true,
  outcome: true,
  target_type: true,
  target_id: true,
  request_id: true,
  action: true,
  module: true,
  description: true,
  ip_address: true,
  meta: true,
  created_at: true,
} satisfies Prisma.LogsSelect;

@Injectable()
export class SistemLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
    filters: SchoolLogFilters = {},
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;
      const from = filters.from ? this.parseDate(filters.from) : null;
      const until = filters.until ? this.parseDate(filters.until) : null;
      if (from && until && from >= until) {
        throw new BadRequestException('Rentang waktu tidak valid');
      }

      const and: Prisma.LogsWhereInput[] = [];
      if (search?.trim()) {
        and.push({
          OR: [
            { action: { contains: search, mode: 'insensitive' } },
            { module: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
            { actor_name: { contains: search, mode: 'insensitive' } },
          ],
        });
      }
      if (filters.actor?.trim()) {
        and.push({
          OR: [
            { actor_name: { contains: filters.actor, mode: 'insensitive' } },
            {
              meta: {
                path: ['actor', 'name'],
                string_contains: filters.actor,
                mode: 'insensitive',
              },
            },
          ],
        });
      }

      const where: Prisma.LogsWhereInput = {
        sekolah_id,
        NOT: { scope: AuditScope.ADMINISTRATOR },
        ...(filters.action
          ? { action: { equals: filters.action, mode: 'insensitive' } }
          : {}),
        ...(filters.module
          ? { module: { contains: filters.module, mode: 'insensitive' } }
          : {}),
        ...(filters.outcome ? { outcome: filters.outcome } : {}),
        ...((from || until) && {
          created_at: {
            ...(from ? { gte: from } : {}),
            ...(until ? { lt: until } : {}),
          },
        }),
        ...(and.length ? { AND: and } : {}),
      };

      const [logs, total] = await this.prisma.$transaction([
        this.prisma.logs.findMany({
          where,
          select: SAFE_LOG_SELECT,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip,
          take: limit,
        }),
        this.prisma.logs.count({ where }),
      ]);

      return {
        data: {
          list: logs.map((log) => this.toSafeDto(log)),
          total,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Gagal mengambil data logs');
    }
  }

  async findOne(sekolah_id: number, id: number) {
    const log = await this.prisma.logs.findFirst({
      where: {
        id,
        sekolah_id,
        NOT: { scope: AuditScope.ADMINISTRATOR },
      },
      select: SAFE_LOG_SELECT,
    });
    if (!log) throw new NotFoundException('Log tidak ditemukan');

    return { data: this.toSafeDto(log) };
  }

  private toSafeDto(log: {
    id: number;
    sekolah_id: number | null;
    user_id: number | null;
    scope: AuditScope | null;
    actor_type: string | null;
    actor_id: number | null;
    actor_name: string | null;
    outcome: string | null;
    target_type: string | null;
    target_id: string | null;
    request_id: string | null;
    action: string;
    module: string | null;
    description: string | null;
    ip_address: string | null;
    meta: Prisma.JsonValue | null;
    created_at: Date;
  }) {
    return {
      ...log,
      scope: log.scope ?? 'LEGACY',
      actor_type: log.actor_type ?? 'UNKNOWN',
      actor_id: log.actor_id ?? log.user_id,
      actor_name: log.actor_name,
      outcome: log.outcome ?? 'UNKNOWN',
      meta: sanitizeAuditMetadata(log.meta),
      created_at_formatted: moment(log.created_at).format(
        'DD MMMM YYYY HH:mm:ss',
      ),
    };
  }

  private parseDate(value: string) {
    const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
    const parsed = hasOffset
      ? DateTime.fromISO(value, { setZone: true })
      : DateTime.fromISO(value, { zone: PLATFORM_TIMEZONE });
    if (!parsed.isValid) {
      throw new BadRequestException('Tanggal filter tidak valid');
    }
    return parsed.toUTC().toJSDate();
  }
}
