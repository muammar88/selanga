import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import {
  Admin,
  AdminSystemRole,
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
} from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

type Actor = { id: number; username: string; fullname: string };
type FindUsersQuery = {
  search?: string;
  page?: number;
  limit?: number;
  includeInactive?: boolean;
};

const PUBLIC_ADMIN_SELECT = {
  id: true,
  fullname: true,
  username: true,
  system_role: true,
  is_active: true,
  group_id: true,
  created_at: true,
  updated_at: true,
  adminGroup: {
    select: {
      id: true,
      name: true,
      description: true,
      allowed_tab_paths: true,
    },
  },
} satisfies Prisma.AdminSelect;

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
  ) {}

  async create(dto: CreateUserDto, actor: Actor) {
    this.assertPasswordBytes(dto.password);
    const password = await bcrypt.hash(dto.password, 10);
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        await this.requireGroup(tx, dto.groupId);
        const admin = await tx.admin.create({
          data: {
            fullname: dto.fullname,
            username: dto.username,
            password,
            system_role: AdminSystemRole.GROUP_USER,
            group_id: dto.groupId,
            is_active: true,
          },
          select: PUBLIC_ADMIN_SELECT,
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: actor.id,
            actorName: actor.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: 'ADMIN_USER_CREATED',
            module: 'Grup dan Pengguna',
            description: `Membuat pengguna platform ${admin.username}.`,
            targetType: 'ADMIN',
            targetId: String(admin.id),
            metadata: {
              groupId: dto.groupId,
              systemRole: AdminSystemRole.GROUP_USER,
            },
          },
          tx,
        );
        return admin;
      });
      return { data: this.toPublic(created) };
    } catch (error) {
      throw this.translateWriteError(error, 'Username sudah digunakan');
    }
  }

  async findAll(query: FindUsersQuery = {}) {
    const page = this.positiveInteger(query.page, 1);
    const limit = Math.min(this.positiveInteger(query.limit, 10), 100);
    const term = query.search?.trim();
    const where: Prisma.AdminWhereInput = {
      ...(query.includeInactive ? {} : { is_active: true }),
      ...(term
        ? {
            OR: [
              { fullname: { contains: term, mode: 'insensitive' } },
              { username: { contains: term, mode: 'insensitive' } },
              { adminGroup: { name: { contains: term, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const [list, total] = await this.prisma.$transaction([
      this.prisma.admin.findMany({
        where,
        select: PUBLIC_ADMIN_SELECT,
        orderBy: [{ is_active: 'desc' }, { fullname: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.admin.count({ where }),
    ]);
    return {
      data: {
        list: list.map((admin) => this.toPublic(admin)),
        total,
        page,
        limit,
      },
    };
  }

  async findOneByUsername(username: string) {
    return this.prisma.admin.findUnique({
      where: { username },
      include: {
        adminGroup: {
          select: { id: true, name: true, allowed_tab_paths: true },
        },
      },
    });
  }

  async findOneById(id: number) {
    return this.prisma.admin.findUnique({
      where: { id },
      include: {
        adminGroup: {
          select: { id: true, name: true, allowed_tab_paths: true },
        },
      },
    });
  }

  async findOne(id: number) {
    this.assertPositiveId(id);
    const admin = await this.prisma.admin.findUnique({
      where: { id },
      select: PUBLIC_ADMIN_SELECT,
    });
    if (!admin) throw new NotFoundException('Pengguna tidak ditemukan');
    return { data: this.toPublic(admin) };
  }

  async update(id: number, dto: UpdateUserDto, actor: Actor) {
    this.assertPositiveId(id);
    if (id === actor.id) {
      throw new ForbiddenException(
        'Perubahan akun sendiri dilakukan melalui halaman profil.',
      );
    }
    if (dto.password) this.assertPasswordBytes(dto.password);
    const password = dto.password ? await bcrypt.hash(dto.password, 10) : null;
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const target = await this.requireMutableUser(tx, id);
        if (dto.groupId) await this.requireGroup(tx, dto.groupId);
        const changesSecurity =
          Boolean(password) ||
          (dto.groupId !== undefined && dto.groupId !== target.group_id);
        const admin = await tx.admin.update({
          where: { id },
          data: {
            ...(dto.fullname !== undefined ? { fullname: dto.fullname } : {}),
            ...(dto.username !== undefined ? { username: dto.username } : {}),
            ...(dto.groupId !== undefined ? { group_id: dto.groupId } : {}),
            ...(password ? { password } : {}),
            ...(changesSecurity
              ? { security_version: { increment: 1 } }
              : {}),
          },
          select: PUBLIC_ADMIN_SELECT,
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: actor.id,
            actorName: actor.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: 'ADMIN_USER_UPDATED',
            module: 'Grup dan Pengguna',
            description: `Memperbarui pengguna platform ${admin.username}.`,
            targetType: 'ADMIN',
            targetId: String(admin.id),
            metadata: {
              groupChanged:
                dto.groupId !== undefined && dto.groupId !== target.group_id,
              passwordChanged: Boolean(password),
            },
          },
          tx,
        );
        return admin;
      });
      return { data: this.toPublic(updated) };
    } catch (error) {
      throw this.translateWriteError(error, 'Username sudah digunakan');
    }
  }

  async remove(id: number, actor: Actor) {
    this.assertPositiveId(id);
    if (id === actor.id) {
      throw new ForbiddenException(
        'Akun sendiri tidak dapat dinonaktifkan dari daftar.',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const target = await this.requireMutableUser(tx, id);
      const admin = await tx.admin.update({
        where: { id },
        data: {
          is_active: false,
          security_version: { increment: 1 },
        },
        select: PUBLIC_ADMIN_SELECT,
      });
      await tx.adminLoginChallenge.updateMany({
        where: { admin_id: id, consumed_at: null },
        data: { consumed_at: new Date() },
      });
      await this.audit.write(
        {
          scope: AuditScope.ADMINISTRATOR,
          actorType: AuditActorType.ADMINISTRATOR,
          actorId: actor.id,
          actorName: actor.fullname,
          outcome: AuditOutcome.SUCCESS,
          action: 'ADMIN_USER_DEACTIVATED',
          module: 'Grup dan Pengguna',
          description: `Menonaktifkan pengguna platform ${target.username}.`,
          targetType: 'ADMIN',
          targetId: String(id),
        },
        tx,
      );
      return {
        message:
          'Akun dinonaktifkan; riwayat transaksi dan audit dipertahankan.',
        data: this.toPublic(admin),
      };
    });
  }

  private async requireGroup(tx: Prisma.TransactionClient, groupId: number) {
    const group = await tx.adminGroup.findUnique({ where: { id: groupId } });
    if (!group) throw new BadRequestException('Grup pengguna tidak ditemukan');
    return group;
  }

  private async requireMutableUser(
    tx: Prisma.TransactionClient,
    id: number,
  ) {
    const admin = await tx.admin.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        system_role: true,
        group_id: true,
        is_active: true,
      },
    });
    if (!admin) throw new NotFoundException('Pengguna tidak ditemukan');
    if (admin.system_role !== AdminSystemRole.GROUP_USER) {
      throw new ForbiddenException(
        'Akun ADMINISTRATOR tidak dapat diubah melalui daftar pengguna.',
      );
    }
    if (!admin.is_active) {
      throw new ConflictException('Akun sudah nonaktif.');
    }
    return admin;
  }

  private toPublic(admin: {
    id: number;
    fullname: string;
    username: string;
    system_role: AdminSystemRole;
    is_active: boolean;
    group_id: number | null;
    created_at: Date;
    updated_at: Date;
    adminGroup: {
      id: number;
      name: string;
      description: string | null;
      allowed_tab_paths: string[];
    } | null;
  }) {
    return {
      id: admin.id,
      fullname: admin.fullname,
      username: admin.username,
      systemRole: admin.system_role,
      isActive: admin.is_active,
      groupId: admin.group_id,
      group: admin.adminGroup
        ? {
            id: admin.adminGroup.id,
            name: admin.adminGroup.name,
            description: admin.adminGroup.description,
            allowedTabPaths: admin.adminGroup.allowed_tab_paths,
          }
        : null,
      createdAt: admin.created_at.toISOString(),
      updatedAt: admin.updated_at.toISOString(),
    };
  }

  private assertPasswordBytes(password: string) {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException('Password maksimal 72 byte UTF-8');
    }
  }

  private assertPositiveId(id: number) {
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException('ID pengguna tidak valid');
    }
  }

  private positiveInteger(value: unknown, fallback: number) {
    if (value === undefined) return fallback;
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      throw new BadRequestException('Parameter pagination tidak valid');
    }
    return parsed;
  }

  private translateWriteError(error: unknown, duplicateMessage: string) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return new ConflictException(duplicateMessage);
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    ) {
      return new ConflictException(
        'Grup pengguna berubah atau tidak lagi tersedia. Muat ulang lalu coba lagi.',
      );
    }
    return error;
  }
}
