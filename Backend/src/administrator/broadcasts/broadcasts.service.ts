import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
  SchoolBroadcastAudienceMode,
  SchoolBroadcastSource,
} from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { acquireSchoolTenantWriteLock } from 'src/common/service/school-tenant-policy';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateBroadcastDto,
  FindBroadcastsDto,
  FindBroadcastSchoolOptionsDto,
  FindRecipientsDto,
  FindSchoolNotificationsDto,
} from './dto/broadcast.dto';

type Actor = { id: number; username: string; fullname: string };

@Injectable()
export class BroadcastsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
  ) {}

  async findAll(query: FindBroadcastsDto) {
    const term = query.search?.trim();
    const where: Prisma.SchoolBroadcastWhereInput = {
      ...(query.source ? { source: query.source } : {}),
      ...(term
        ? {
            OR: [
              { title: { contains: term, mode: 'insensitive' } },
              { body: { contains: term, mode: 'insensitive' } },
              { sender_name_snapshot: { contains: term, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...((query.from || query.until) && {
        sent_at: {
          ...(query.from ? { gte: new Date(query.from) } : {}),
          ...(query.until ? { lt: new Date(query.until) } : {}),
        },
      }),
    };
    const [list, total] = await this.prisma.$transaction([
      this.prisma.schoolBroadcast.findMany({
        where,
        include: { recipients: { select: { read_at: true } } },
        orderBy: [{ sent_at: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.schoolBroadcast.count({ where }),
    ]);
    return {
      data: {
        list: list.map((broadcast) => ({
          ...this.toBroadcastDto(broadcast),
          readCount: broadcast.recipients.filter((row) => row.read_at).length,
        })),
        total,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async schoolOptions(query: FindBroadcastSchoolOptionsDto) {
    const term = query.search?.trim();
    const where: Prisma.SekolahWhereInput = {
      deletion_requested_at: null,
      ...(term
        ? {
            OR: [
              { name: { contains: term, mode: 'insensitive' } },
              {
                kabupaten_kota: {
                  contains: term,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.sekolah.findMany({
        where,
        select: { id: true, uuid: true, name: true, kabupaten_kota: true },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.sekolah.count({ where }),
    ]);
    return {
      data: {
        list: rows.map((school) => ({
          id: school.id,
          uuid: school.uuid,
          name: school.name,
          region: school.kabupaten_kota,
        })),
        total,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async createManual(dto: CreateBroadcastDto, actor: Actor) {
    const schoolUuids = [...new Set((dto.schoolUuids ?? []).map((id) => id.trim()))];
    if (
      dto.mode === SchoolBroadcastAudienceMode.SELECTED &&
      schoolUuids.length === 0
    ) {
      throw new BadRequestException('Pilih minimal satu sekolah');
    }
    if (
      dto.mode === SchoolBroadcastAudienceMode.ALL_AT_SEND &&
      schoolUuids.length > 0
    ) {
      throw new BadRequestException(
        'Mode semua sekolah tidak menerima daftar target terselubung',
      );
    }
    const payloadHash = this.hash({
      title: dto.title,
      body: dto.body,
      mode: dto.mode,
      schoolUuids: schoolUuids.sort(),
    });
    try {
      const created = await this.prisma.$transaction(
        async (tx) => {
          const initialTargets =
            dto.mode === SchoolBroadcastAudienceMode.ALL_AT_SEND
              ? await tx.sekolah.findMany({
                  where: { deletion_requested_at: null },
                  select: { id: true, uuid: true, name: true },
                  orderBy: { id: 'asc' },
                })
              : await tx.sekolah.findMany({
                  where: {
                    uuid: { in: schoolUuids },
                    deletion_requested_at: null,
                  },
                  select: { id: true, uuid: true, name: true },
                  orderBy: { id: 'asc' },
                });
          if (
            dto.mode === SchoolBroadcastAudienceMode.SELECTED &&
            initialTargets.length !== schoolUuids.length
          ) {
            throw new BadRequestException(
              'Salah satu sekolah target tidak ditemukan atau sedang dihapus',
            );
          }
          if (initialTargets.length === 0) {
            throw new BadRequestException(
              'Tidak ada sekolah eligible untuk menerima pesan',
            );
          }
          for (const school of initialTargets) {
            await acquireSchoolTenantWriteLock(tx, school.id);
          }
          const targets = await tx.sekolah.findMany({
            where: {
              id: { in: initialTargets.map((school) => school.id) },
              deletion_requested_at: null,
            },
            select: { id: true, uuid: true, name: true },
            orderBy: { id: 'asc' },
          });
          if (targets.length !== initialTargets.length) {
            throw new ConflictException(
              'Target sekolah berubah saat pesan disiapkan. Muat ulang lalu coba lagi.',
            );
          }
          const broadcast = await tx.schoolBroadcast.create({
            data: {
              title: dto.title,
              body: dto.body,
              source: SchoolBroadcastSource.MANUAL,
              sender_admin_id: actor.id,
              sender_name_snapshot: actor.fullname,
              audience_mode: dto.mode,
              recipient_count_at_send: targets.length,
              request_key: dto.requestKey,
              request_payload_hash: payloadHash,
            },
          });
          await tx.schoolBroadcastRecipient.createMany({
            data: targets.map((school) => ({
              id: randomUUID(),
              broadcast_id: broadcast.id,
              sekolah_id: school.id,
              school_uuid_snapshot: school.uuid,
              school_name_snapshot: school.name,
            })),
          });
          await this.audit.write(
            {
              scope: AuditScope.ADMINISTRATOR,
              actorType: AuditActorType.ADMINISTRATOR,
              actorId: actor.id,
              actorName: actor.fullname,
              outcome: AuditOutcome.SUCCESS,
              action: 'SCHOOL_BROADCAST_SENT',
              module: 'Broadcast',
              description: `Mengirim broadcast ${broadcast.id}.`,
              targetType: 'SCHOOL_BROADCAST',
              targetId: broadcast.id,
              metadata: {
                mode: dto.mode,
                recipientCount: targets.length,
              },
            },
            tx,
          );
          return broadcast;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      return { data: this.toBroadcastDto(created) };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.schoolBroadcast.findFirst({
          where: {
            sender_admin_id: actor.id,
            request_key: dto.requestKey,
          },
        });
        if (existing?.request_payload_hash === payloadHash) {
          return { data: this.toBroadcastDto(existing) };
        }
        throw new ConflictException(
          'Request key sudah digunakan dengan payload berbeda',
        );
      }
      throw error;
    }
  }

  async findOne(id: string) {
    const broadcast = await this.prisma.schoolBroadcast.findUnique({
      where: { id },
      include: { recipients: { select: { read_at: true } } },
    });
    if (!broadcast) throw new NotFoundException('Broadcast tidak ditemukan');
    return {
      data: {
        ...this.toBroadcastDto(broadcast),
        readCount: broadcast.recipients.filter((row) => row.read_at).length,
      },
    };
  }

  async recipients(id: string, query: FindRecipientsDto) {
    const [list, total] = await this.prisma.$transaction([
      this.prisma.schoolBroadcastRecipient.findMany({
        where: { broadcast_id: id },
        orderBy: [{ school_name_snapshot: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.schoolBroadcastRecipient.count({
        where: { broadcast_id: id },
      }),
    ]);
    return {
      data: {
        list: list.map((recipient) => ({
          id: recipient.id,
          schoolId: recipient.sekolah_id,
          schoolUuid: recipient.school_uuid_snapshot,
          schoolName: recipient.school_name_snapshot,
          readAt: recipient.read_at?.toISOString() ?? null,
        })),
        total,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async inbox(
    school: { id: number; uuid: string },
    query: FindSchoolNotificationsDto,
  ) {
    const where: Prisma.SchoolBroadcastRecipientWhereInput = {
      sekolah_id: school.id,
      ...(query.unread === 'true' ? { read_at: null } : {}),
    };
    const [list, total, unreadCount] = await this.prisma.$transaction([
      this.prisma.schoolBroadcastRecipient.findMany({
        where,
        include: { broadcast: true },
        orderBy: [
          { broadcast: { sent_at: 'desc' } },
          { id: 'desc' },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.schoolBroadcastRecipient.count({ where }),
      this.prisma.schoolBroadcastRecipient.count({
        where: { sekolah_id: school.id, read_at: null },
      }),
    ]);
    return {
      data: {
        list: list.map((receipt) => ({
          id: receipt.broadcast.id,
          receiptId: receipt.id,
          title: receipt.broadcast.title,
          source: receipt.broadcast.source,
          sentAt: receipt.broadcast.sent_at.toISOString(),
          readAt: receipt.read_at?.toISOString() ?? null,
        })),
        total,
        unreadCount,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async unreadCount(school: { id: number; uuid: string }) {
    return {
      data: {
        unreadCount: await this.prisma.schoolBroadcastRecipient.count({
          where: { sekolah_id: school.id, read_at: null },
        }),
      },
    };
  }

  async inboxDetail(school: { id: number; uuid: string }, id: string) {
    const receipt = await this.prisma.schoolBroadcastRecipient.findFirst({
      where: {
        sekolah_id: school.id,
        broadcast_id: id,
        school_uuid_snapshot: school.uuid,
      },
      include: { broadcast: true },
    });
    if (!receipt) throw new NotFoundException('Pesan tidak ditemukan');
    return {
      data: {
        ...this.toBroadcastDto(receipt.broadcast),
        readAt: receipt.read_at?.toISOString() ?? null,
      },
    };
  }

  async markRead(school: { id: number; uuid: string }, id: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const receipt = await tx.schoolBroadcastRecipient.findFirst({
          where: {
            sekolah_id: school.id,
            broadcast_id: id,
            school_uuid_snapshot: school.uuid,
          },
          select: { id: true },
        });
        if (!receipt) throw new NotFoundException('Pesan tidak ditemukan');
        await tx.$queryRaw`
          SELECT "id" FROM "SchoolBroadcastRecipient"
          WHERE "id" = ${receipt.id}::uuid
          FOR UPDATE
        `;
        const current = await tx.schoolBroadcastRecipient.findUniqueOrThrow({
          where: { id: receipt.id },
        });
        const readAt = current.read_at ?? new Date();
        if (!current.read_at) {
          await tx.schoolBroadcastRecipient.update({
            where: { id: receipt.id },
            data: { read_at: readAt },
          });
        }
        const unreadCount = await tx.schoolBroadcastRecipient.count({
          where: { sekolah_id: school.id, read_at: null },
        });
        return {
          data: {
            readAt: readAt.toISOString(),
            unreadCount,
          },
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  private toBroadcastDto(broadcast: {
    id: string;
    title: string;
    body: string;
    source: SchoolBroadcastSource;
    sender_name_snapshot: string | null;
    audience_mode: SchoolBroadcastAudienceMode;
    recipient_count_at_send: number;
    sent_at: Date;
  }) {
    return {
      id: broadcast.id,
      title: broadcast.title,
      body: broadcast.body,
      source: broadcast.source,
      senderName: broadcast.sender_name_snapshot,
      audienceMode: broadcast.audience_mode,
      recipientCount: broadcast.recipient_count_at_send,
      sentAt: broadcast.sent_at.toISOString(),
    };
  }

  private hash(value: unknown) {
    return createHash('sha256')
      .update(JSON.stringify(value))
      .digest('hex');
  }
}
