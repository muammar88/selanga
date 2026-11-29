import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditScope, Prisma } from '@prisma/client';
import { sanitizeAuditMetadata } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { FindPlatformLogsDto } from './dto/find-platform-logs.dto';
import { DateTime } from 'luxon';

type PlatformLogTab = 'school' | 'administrator';
const PLATFORM_TIMEZONE =
  process.env.PLATFORM_TIMEZONE?.trim() || 'Asia/Jakarta';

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
  sekolah: {
    select: {
      id: true,
      uuid: true,
      name: true,
    },
  },
} satisfies Prisma.LogsSelect;

@Injectable()
export class PlatformLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tab: PlatformLogTab, query: FindPlatformLogsDto) {
    const where = this.buildWhere(tab, query);
    const skip = (query.page - 1) * query.limit;
    const [logs, total] = await this.prisma.$transaction([
      this.prisma.logs.findMany({
        where,
        select: SAFE_LOG_SELECT,
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.logs.count({ where }),
    ]);

    return {
      data: {
        list: logs.map((log) => this.toDto(log)),
        total,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async findOne(tab: PlatformLogTab, id: number) {
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('ID log tidak valid');
    }

    const log = await this.prisma.logs.findFirst({
      where: {
        id,
        ...(tab === 'administrator'
          ? { scope: AuditScope.ADMINISTRATOR }
          : { NOT: { scope: AuditScope.ADMINISTRATOR } }),
      },
      select: SAFE_LOG_SELECT,
    });

    if (!log) throw new NotFoundException('Log tidak ditemukan');
    return { data: this.toDto(log) };
  }

  async listSchools(search?: string) {
    const trimmed = search?.trim();
    return {
      data: await this.prisma.sekolah.findMany({
        where: trimmed
          ? {
              OR: [
                { name: { contains: trimmed, mode: 'insensitive' } },
                { kabupaten_kota: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : undefined,
        select: { id: true, uuid: true, name: true, kabupaten_kota: true },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        take: 200,
      }),
    };
  }

  private buildWhere(
    tab: PlatformLogTab,
    query: FindPlatformLogsDto,
  ): Prisma.LogsWhereInput {
    const from = query.from ? this.parseDate(query.from) : null;
    const until = query.until ? this.parseDate(query.until) : null;
    if (from && until && from >= until) {
      throw new BadRequestException('Rentang waktu tidak valid');
    }

    const search = query.search?.trim();
    return {
      ...(tab === 'administrator'
        ? { scope: AuditScope.ADMINISTRATOR }
        : { NOT: { scope: AuditScope.ADMINISTRATOR } }),
      ...(query.sekolahId ? { sekolah_id: query.sekolahId } : {}),
      ...(query.action
        ? { action: { equals: query.action, mode: 'insensitive' } }
        : {}),
      ...(query.module
        ? { module: { contains: query.module, mode: 'insensitive' } }
        : {}),
      ...(query.actor
        ? {
            OR: [
              { actor_name: { contains: query.actor, mode: 'insensitive' } },
              {
                meta: {
                  path: ['actor', 'name'],
                  string_contains: query.actor,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
      ...(query.outcome ? { outcome: query.outcome } : {}),
      ...((from || until) && {
        created_at: {
          ...(from ? { gte: from } : {}),
          ...(until ? { lt: until } : {}),
        },
      }),
      ...(search
        ? {
            AND: [
              {
                OR: [
                  {
                    action: { contains: search, mode: 'insensitive' },
                  },
                  {
                    module: { contains: search, mode: 'insensitive' },
                  },
                  {
                    description: { contains: search, mode: 'insensitive' },
                  },
                  {
                    actor_name: { contains: search, mode: 'insensitive' },
                  },
                ],
              },
            ],
          }
        : {}),
    };
  }

  private toDto(log: {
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
    sekolah: { id: number; uuid: string; name: string | null } | null;
  }) {
    return {
      id: log.id,
      scope: log.scope ?? 'LEGACY',
      actorType: log.actor_type ?? 'UNKNOWN',
      actorId: log.actor_id ?? log.user_id,
      actorName: log.actor_name?.trim() || this.legacyActorName(log.meta),
      outcome: log.outcome ?? 'UNKNOWN',
      action: log.action,
      module: log.module,
      description: log.description,
      school: log.sekolah
        ? {
            id: log.sekolah.id,
            uuid: log.sekolah.uuid,
            name: log.sekolah.name,
          }
        : null,
      target: {
        type: log.target_type,
        id: log.target_id,
      },
      requestId: log.request_id,
      ipAddress: log.ip_address,
      metadata: sanitizeAuditMetadata(log.meta),
      createdAt: log.created_at.toISOString(),
    };
  }

  private legacyActorName(meta: Prisma.JsonValue | null): string | null {
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return null;
    const actor = meta.actor;
    if (!actor || typeof actor !== 'object' || Array.isArray(actor)) return null;
    return typeof actor.name === 'string' && actor.name.trim()
      ? actor.name.trim()
      : null;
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
