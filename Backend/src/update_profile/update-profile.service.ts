import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { instanceToPlain, plainToInstance } from 'class-transformer';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { lockWritableSchool } from 'src/common/service/school-tenant-policy';
import { PegawaiService } from 'src/sekolah/pegawai/pegawai.service';

import { UpdateProfileSekolahDto } from './dto/update-profile-admin-sekolah.dto';
import { UpdateProfileAdminDto } from './dto/update-profile-admin.dto';
import { UpdateProfilePegawaiDto } from './dto/update-profile-pegawai.dto';

import { SekolahProfile } from './entities/update-profile-admin-sekolah.entity';
import { Admin } from './entities/update-profile-admin.entity';
import { PegawaiProfile } from './entities/update-profile-pegawai.entity';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AdminSessionService } from 'src/administrator/auth/admin-session.service';

@Injectable()
export class UpdateProfileService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private adminSessions: AdminSessionService,
    private pegawaiService: PegawaiService,
  ) {}

  // ─────────────────────────────────────────
  // UPDATE ADMIN
  // ─────────────────────────────────────────
  async updateAdmin(
    id: number,
    dto: UpdateProfileAdminDto,
    auth: { mfaVerified: boolean } = { mfaVerified: false },
  ) {
    if (!dto) {
      throw new BadRequestException('Data update tidak boleh kosong');
    }
    const data: any = {};

    const admin = await this.prisma.admin.findUnique({ where: { id } });
    if (!admin) throw new NotFoundException('Admin tidak ditemukan');

    if (dto.username !== undefined) {
      const existing = await this.prisma.admin.findUnique({
        where: { username: dto.username },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Username sudah digunakan');
      }
      data.username = dto.username;
    }

    if (dto.fullname !== undefined) {
      data.fullname = dto.fullname;
    }

    if (dto.password) {
      if (!dto.currentPassword) {
        throw new BadRequestException('Password saat ini wajib diisi');
      }
      if (!(await bcrypt.compare(dto.currentPassword, admin.password))) {
        throw new BadRequestException('Password saat ini tidak sesuai');
      }
      if (dto.password !== dto.confirmPassword) {
        throw new BadRequestException('Password dan konfirmasi tidak cocok');
      }
      data.password = await bcrypt.hash(dto.password, 10);
      data.security_version = { increment: 1 };
    }

    const updated = await this.prisma.admin.update({
      where: { id },
      data,
      select: {
        id: true,
        username: true,
        fullname: true,
        security_version: true,
        system_role: true,
        group_id: true,
        is_active: true,
        adminGroup: {
          select: { id: true, name: true, allowed_tab_paths: true },
        },
      },
    });

    const tokens = await this.adminSessions.issue(updated, {
      mfaVerified: auth.mfaVerified,
      authMethod: auth.mfaVerified ? 'password_totp' : 'password',
    });

    return {
      message: 'Profil berhasil diperbarui',
      ...tokens,
      data: {
        id: updated.id,
        username: updated.username,
        fullname: updated.fullname,
        role: 'administrator',
        systemRole: updated.system_role,
        isActive: updated.is_active,
        group: updated.adminGroup,
        effectiveTabPaths:
          updated.system_role === 'ADMINISTRATOR'
            ? null
            : (updated.adminGroup?.allowed_tab_paths ?? []),
      },
    };
  }

  async getMeAdmin(id: number) {
    const admin = await this.prisma.admin.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        fullname: true,
        system_role: true,
        group_id: true,
        is_active: true,
        adminGroup: {
          select: { id: true, name: true, allowed_tab_paths: true },
        },
      },
    });
    if (!admin) throw new NotFoundException('Admin tidak ditemukan');
    return {
      data: {
        id: admin.id,
        username: admin.username,
        fullname: admin.fullname,
        role: 'administrator',
        systemRole: admin.system_role,
        isActive: admin.is_active,
        groupId: admin.group_id,
        group: admin.adminGroup,
        effectiveTabPaths:
          admin.system_role === 'ADMINISTRATOR'
            ? null
            : (admin.adminGroup?.allowed_tab_paths ?? []),
      },
    };
  }

  // ─────────────────────────────────────────
  // UPDATE SEKOLAH
  // ─────────────────────────────────────────
  async updateSekolah(
    sekolahId: number,
    id: number,
    dto: UpdateProfileSekolahDto,
    metadata: { uuid: string; role: string; name: string },
  ) {
    const data: any = {};

    const sekolah = await this.prisma.sekolah.findUnique({
      where: { id: sekolahId },
    });
    if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

    if (dto.username !== undefined) {
      const existing = await this.prisma.sekolah.findFirst({
        where: { username: dto.username, id: { not: sekolahId } },
      });
      if (existing) {
        throw new ConflictException('Username sudah digunakan');
      }
      data.username = dto.username;
    }

    if (dto.password) {
      if (dto.password !== dto.confirmPassword) {
        throw new BadRequestException('Password dan konfirmasi tidak cocok');
      }
      data.password = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.prisma.sekolah.update({
      where: { id: sekolahId },
      data,
    });

    // Generate new token
    const payload = {
      id: updated.id,
      uuid: metadata.uuid,
      role: metadata.role,
      username: updated.username,
      name: metadata.name,
    };

    const access_token = await this.jwtService.signAsync(payload, {
      secret: updated.jwt_secret_sekolah as string,
      expiresIn: updated.jwt_secret_expires_sekolah as any,
    });

    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: updated.jwt_refresh_secret_sekolah as string,
      expiresIn: updated.jwt_refresh_secret_expires_sekolah as any,
    });

    const serializedData = instanceToPlain(
      plainToInstance(SekolahProfile, updated),
    );

    return {
      message: 'Profil berhasil diperbarui',
      access_token,
      refresh_token,
      data: {
        ...serializedData,
      },
    };
  }

  // ─────────────────────────────────────────
  // UPDATE PEGAWAI
  // ─────────────────────────────────────────
  async updatePegawai(
    sekolahId: number,
    id: number,
    dto: UpdateProfilePegawaiDto,
    metadata: { uuid: string; role: string },
  ) {
    if (!dto) {
      throw new BadRequestException('Data update tidak boleh kosong');
    }
    const data: any = {};

    if (dto.name !== undefined) data.name = dto.name;
    if (dto.nip !== undefined) data.nip = dto.nip;
    if (dto.jabatan_id !== undefined) data.jabatan_id = dto.jabatan_id;

    if (dto.password) {
      if (dto.password !== dto.confirmPassword) {
        throw new BadRequestException('Password dan konfirmasi tidak cocok');
      }
      data.password = await bcrypt.hash(dto.password, 10);
    }

    const result = await this.prisma.$transaction(
      async (tx) => {
        await lockWritableSchool(tx, sekolahId);
        const pegawai = await tx.pegawai.findFirst({
          where: { id: id, sekolah_id: sekolahId },
        });
        if (!pegawai) throw new NotFoundException('Pegawai tidak ditemukan');

        if (dto.jabatan_id !== undefined) {
          await this.pegawaiService.assertJabatanInSchool(
            tx,
            sekolahId,
            dto.jabatan_id,
          );
        }
        if (dto.username !== undefined && dto.username !== pegawai.username) {
          const existing = await tx.pegawai.findFirst({
            where: {
              username: dto.username,
              id: { not: id },
              sekolah_id: sekolahId,
            },
            select: { id: true },
          });
          if (existing) {
            throw new ConflictException('Username sudah digunakan');
          }
          data.username = dto.username;
        }

        const updated = await tx.pegawai.update({
          where: { id: id, sekolah_id: sekolahId },
          data,
          include: { sekolah: true },
        });
        const payload = {
          id: updated.id,
          uuid: metadata.uuid,
          role: metadata.role,
          username: updated.username,
          name: updated.name,
        };
        const access_token = await this.jwtService.signAsync(payload, {
          secret: updated.sekolah.jwt_secret_sekolah as string,
          expiresIn: updated.sekolah.jwt_secret_expires_sekolah as any,
        });
        const refresh_token = await this.jwtService.signAsync(payload, {
          secret: updated.sekolah.jwt_refresh_secret_sekolah as string,
          expiresIn: updated.sekolah.jwt_refresh_secret_expires_sekolah as any,
        });
        await tx.pegawai.update({
          where: { id: updated.id },
          data: { refresh_token },
        });
        return { updated, access_token, refresh_token };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    const serializedData = instanceToPlain(
      plainToInstance(PegawaiProfile, result.updated),
    );

    return {
      message: 'Profil berhasil diperbarui',
      access_token: result.access_token,
      refresh_token: result.refresh_token,
      data: {
        ...serializedData,
      },
    };
  }

  async getMeSekolahOrPegawai(id: number, role: string) {
    if (role === 'admin') {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id },
      });
      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');
      return {
        ...instanceToPlain(plainToInstance(SekolahProfile, sekolah)),
        role,
      };
    } else if (role === 'pegawai') {
      const pegawai = await this.prisma.pegawai.findUnique({
        where: { id },
        include: {
          jabatanSekolah: true,
        },
      });
      if (!pegawai) throw new NotFoundException('Pegawai tidak ditemukan');

      const { jabatanSekolah, ...pegawaiData } = pegawai;

      return {
        ...instanceToPlain(
          plainToInstance(PegawaiProfile, {
            ...pegawaiData,
            jabatan_sekolah: jabatanSekolah?.name,
          }),
        ),
        role,
      };
    }
    throw new BadRequestException('Role tidak valid');
  }
}
