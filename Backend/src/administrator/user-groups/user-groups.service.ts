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
} from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { AdminAccessPolicyService } from '../common/admin-access-policy.service';
import { AdminNavigationService } from '../common/admin-navigation.service';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateUserGroupDto,
  FindUserGroupsDto,
  UpdateUserGroupDto,
} from './dto/user-group.dto';

type Actor = { id: number; username: string; fullname: string };

@Injectable()
export class UserGroupsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogService,
    private readonly policy: AdminAccessPolicyService,
    private readonly navigation: AdminNavigationService,
  ) {}

  async findAll(query: FindUserGroupsDto) {
    const term = query.search?.trim();
    const where: Prisma.AdminGroupWhereInput = term
      ? {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        }
      : {};
    const [list, total] = await this.prisma.$transaction([
      this.prisma.adminGroup.findMany({
        where,
        include: {
          _count: {
            select: {
              admins: { where: { is_active: true } },
            },
          },
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.adminGroup.count({ where }),
    ]);
    return {
      data: {
        list: list.map((group) => this.toDto(group)),
        total,
        page: query.page,
        limit: query.limit,
      },
    };
  }

  async accessOptions() {
    return this.navigation.accessCatalog();
  }

  async findOne(id: number) {
    const group = await this.prisma.adminGroup.findUnique({
      where: { id },
      include: {
        _count: {
          select: { admins: { where: { is_active: true } } },
        },
      },
    });
    if (!group) throw new NotFoundException('Grup pengguna tidak ditemukan');
    return { data: this.toDto(group) };
  }

  async create(dto: CreateUserGroupDto, actor: Actor) {
    const allowedTabPaths = await this.validatedPaths(dto.allowedTabPaths);
    try {
      const group = await this.prisma.$transaction(async (tx) => {
        const created = await tx.adminGroup.create({
          data: {
            name: dto.name.trim(),
            normalized_name: this.normalizeName(dto.name),
            description: dto.description?.trim() || null,
            allowed_tab_paths: allowedTabPaths,
          },
          include: { _count: { select: { admins: true } } },
        });
        await this.writeAudit(tx, actor, created.id, 'ADMIN_GROUP_CREATED');
        return created;
      });
      return { data: this.toDto(group) };
    } catch (error) {
      throw this.translateWriteError(error, 'Nama grup sudah digunakan');
    }
  }

  async update(id: number, dto: UpdateUserGroupDto, actor: Actor) {
    const allowedTabPaths =
      dto.allowedTabPaths === undefined
        ? undefined
        : await this.validatedPaths(dto.allowedTabPaths);
    try {
      const group = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.adminGroup.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException('Grup pengguna tidak ditemukan');
        const updated = await tx.adminGroup.update({
          where: { id },
          data: {
            ...(dto.name !== undefined
              ? {
                  name: dto.name.trim(),
                  normalized_name: this.normalizeName(dto.name),
                }
              : {}),
            ...(dto.description !== undefined
              ? { description: dto.description.trim() || null }
              : {}),
            ...(allowedTabPaths !== undefined
              ? { allowed_tab_paths: allowedTabPaths }
              : {}),
          },
          include: {
            _count: { select: { admins: { where: { is_active: true } } } },
          },
        });
        await this.writeAudit(tx, actor, id, 'ADMIN_GROUP_UPDATED');
        return updated;
      });
      return { data: this.toDto(group) };
    } catch (error) {
      throw this.translateWriteError(error, 'Nama grup sudah digunakan');
    }
  }

  async remove(id: number, actor: Actor) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const group = await tx.adminGroup.findUnique({
          where: { id },
          include: { _count: { select: { admins: true } } },
        });
        if (!group) throw new NotFoundException('Grup pengguna tidak ditemukan');
        if (group._count.admins > 0) {
          throw new ConflictException(
            'Grup masih dirujuk akun, termasuk akun nonaktif. Pindahkan anggota terlebih dahulu.',
          );
        }
        await tx.adminGroup.delete({ where: { id } });
        await this.writeAudit(tx, actor, id, 'ADMIN_GROUP_DELETED');
        return { message: 'Grup pengguna dihapus' };
      });
    } catch (error) {
      throw this.translateWriteError(
        error,
        'Grup masih dirujuk akun dan tidak dapat dihapus',
      );
    }
  }

  private async validatedPaths(paths: string[]) {
    const sanitized = this.policy.sanitizeGrantPaths(paths);
    const catalog = await this.navigation.accessCatalog();
    const valid = new Set<string>();
    for (const menu of catalog.data) {
      for (const tab of menu.tabs ?? []) {
        if (tab.path) valid.add(tab.path);
      }
      for (const submenu of menu.submenus ?? []) {
        for (const tab of submenu.tabs ?? []) {
          if (tab.path) valid.add(tab.path);
        }
      }
    }
    const invalid = sanitized.filter((path) => !valid.has(path));
    if (invalid.length > 0) {
      throw new BadRequestException(
        `Tab tidak dikenal atau belum siap: ${invalid.join(', ')}`,
      );
    }
    return sanitized;
  }

  private normalizeName(name: string) {
    return name.trim().toLocaleLowerCase('id-ID');
  }

  private async writeAudit(
    tx: Prisma.TransactionClient,
    actor: Actor,
    groupId: number,
    action: string,
  ) {
    await this.audit.write(
      {
        scope: AuditScope.ADMINISTRATOR,
        actorType: AuditActorType.ADMINISTRATOR,
        actorId: actor.id,
        actorName: actor.fullname,
        outcome: AuditOutcome.SUCCESS,
        action,
        module: 'Grup dan Pengguna',
        description: 'Perubahan konfigurasi grup pengguna.',
        targetType: 'ADMIN_GROUP',
        targetId: String(groupId),
      },
      tx,
    );
  }

  private toDto(group: {
    id: number;
    name: string;
    description: string | null;
    allowed_tab_paths: string[];
    created_at: Date;
    updated_at: Date;
    _count: { admins: number };
  }) {
    return {
      id: group.id,
      name: group.name,
      description: group.description,
      allowedTabPaths: group.allowed_tab_paths,
      activeUserCount: group._count.admins,
      allowedTabCount: group.allowed_tab_paths.length,
      createdAt: group.created_at.toISOString(),
      updatedAt: group.updated_at.toISOString(),
    };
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
        'Grup masih dirujuk akun dan tidak dapat dihapus',
      );
    }
    return error;
  }
}
