import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { instanceToPlain, plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';

import { UpdateProfileSekolahDto } from './dto/update-profile-admin-sekolah.dto';
import { UpdateProfileAdminDto } from './dto/update-profile-admin.dto';
import { UpdateProfilePegawaiDto } from './dto/update-profile-pegawai.dto';

import { SekolahProfile } from './entities/update-profile-admin-sekolah.entity';
import { Admin } from './entities/update-profile-admin.entity';
import { PegawaiProfile } from './entities/update-profile-pegawai.entity';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class UpdateProfileService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  // ─────────────────────────────────────────
  // UPDATE ADMIN
  // ─────────────────────────────────────────
  async updateAdmin(id: number, dto: UpdateProfileAdminDto) {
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
      if (dto.password !== dto.confirmPassword) {
        throw new BadRequestException('Password dan konfirmasi tidak cocok');
      }
      data.password = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.prisma.admin.update({
      where: { id },
      data,
    });

    // Generate new token
    const payload = {
      id: updated.id,
      username: updated.username,
      fullname: updated.fullname,
    };

    const access_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: Number(this.configService.get('JWT_EXPIRES') ?? 3600),
    });

    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_SECRET'), // Anda bisa ganti secret khusus jika ada
      expiresIn: Number(this.configService.get('JWT_EXPIRES') ?? 3600) * 24, // Contoh: 24 jam
    });

    const serializedData = instanceToPlain(plainToInstance(Admin, updated));

    return {
      message: 'Profil berhasil diperbarui',
      data: {
        ...serializedData,
        access_token,
        refresh_token,
      },
    };
  }

  async getMeAdmin(id: number) {
    const admin = await this.prisma.admin.findUnique({
      where: { id },
    });
    if (!admin) throw new NotFoundException('Admin tidak ditemukan');
    return { data: plainToInstance(Admin, admin) };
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
      secret: this.configService.get('JWT_SECRET_SEKOLAH'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
    });

    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET_SEKOLAH'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
    });

    // Simpan refresh_token ke database
    await this.prisma.sekolah.update({
      where: { id: updated.id },
      data: { refresh_token },
    });

    const serializedData = instanceToPlain(
      plainToInstance(SekolahProfile, updated),
    );

    return {
      message: 'Profil berhasil diperbarui',
      data: {
        ...serializedData,
        access_token,
        refresh_token,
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

    const pegawai = await this.prisma.pegawai.findFirst({
      where: { id: id, sekolah_id: sekolahId },
    });
    if (!pegawai) throw new NotFoundException('Pegawai tidak ditemukan');

    if (dto.name !== undefined) data.name = dto.name;
    if (dto.nip !== undefined) data.nip = dto.nip;
    if (dto.jabatan_id !== undefined) data.jabatan_id = dto.jabatan_id;

    if (dto.username !== undefined) {
      const existing = await this.prisma.pegawai.findFirst({
        where: {
          username: dto.username,
          id: { not: id },
          sekolah_id: sekolahId,
        },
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

    const updated = await this.prisma.pegawai.update({
      where: { id: id, sekolah_id: sekolahId },
      data,
    });

    // Generate new token
    const payload = {
      id: updated.id,
      uuid: metadata.uuid,
      role: metadata.role,
      username: updated.username,
      name: updated.name,
    };

    const access_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_SECRET_SEKOLAH'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
    });

    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET_SEKOLAH'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_SEKOLAH'),
    });

    // Simpan refresh_token ke database
    await this.prisma.pegawai.update({
      where: { id: updated.id },
      data: { refresh_token },
    });

    const serializedData = instanceToPlain(
      plainToInstance(PegawaiProfile, updated),
    );

    return {
      message: 'Profil berhasil diperbarui',
      data: {
        ...serializedData,
        access_token,
        refresh_token,
      },
    };
  }

  async getMeSekolahOrPegawai(id: number, role: string) {
    if (role === 'admin') {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id },
      });
      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');
      return plainToInstance(SekolahProfile, sekolah);
    } else if (role === 'pegawai') {
      const pegawai = await this.prisma.pegawai.findUnique({
        where: { id },
        include: {
          jabatanSekolah: true,
        },
      });
      if (!pegawai) throw new NotFoundException('Pegawai tidak ditemukan');

      const { jabatanSekolah, ...pegawaiData } = pegawai;

      return plainToInstance(PegawaiProfile, {
        ...pegawaiData,
        jabatan_sekolah: jabatanSekolah?.name,
      });
    }
    throw new BadRequestException('Role tidak valid');
  }
}
