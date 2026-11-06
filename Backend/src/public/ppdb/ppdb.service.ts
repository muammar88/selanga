import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { RegisterPpdbDto } from './dto/register-ppdb.dto';
import { CheckStatusDto } from './dto/check-status.dto';

@Injectable()
export class PpdbPublicService {
  constructor(private readonly prisma: PrismaService) {}

  async register(
    uuid: string,
    registerDto: RegisterPpdbDto,
    files: Array<Express.Multer.File>,
  ) {
    try {
      const { ppdb_id, ppdb_jalur_id, name, nem, nisn, email, data } = registerDto;

      // Identitas sekolah diambil dari uuid pada URL, bukan dari body request.
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
        select: { id: true },
      });

      if (!sekolah) {
        throw new BadRequestException('Sekolah tidak ditemukan.');
      }

      const sekolahId = sekolah.id;

      // Ensure PPDB is active and belongs to the school
      const ppdb = await this.prisma.ppdb.findFirst({
        where: { id: Number(ppdb_id), sekolah_id: sekolahId },
      });

      if (!ppdb || !ppdb.active) {
        throw new BadRequestException('PPDB period is not active or not found.');
      }

      const nisnNormalized = nisn.trim();
      const emailNormalized = email.trim().toLowerCase();

      // Pemeriksaan dini untuk memberi pesan yang jelas. Race condition ditutup
      // oleh unique index di database.
      const existingNisn = await this.prisma.pendaftarPpdb.findFirst({
        where: {
          sekolah_id: sekolahId,
          ppdb_id: Number(ppdb_id),
          nisn: nisnNormalized,
        },
      });

      if (existingNisn) {
        throw new ConflictException('NISN sudah terdaftar pada periode PPDB ini.');
      }

      const existingEmail = await this.prisma.pendaftarPpdb.findFirst({
        where: {
          sekolah_id: sekolahId,
          ppdb_id: Number(ppdb_id),
          email: emailNormalized,
        },
      });

      if (existingEmail) {
        throw new ConflictException('Email sudah terdaftar pada periode PPDB ini.');
      }

      // Pertahankan pemeriksaan duplikat NEM yang sudah ada.
      const existingNem = await this.prisma.pendaftarPpdb.findFirst({
        where: {
          sekolah_id: sekolahId,
          ppdb_id: Number(ppdb_id),
          nem: nem,
        },
      });

      if (existingNem) {
        throw new ConflictException(
          'Anda sudah pernah mendaftar pada periode PPDB ini menggunakan NEM tersebut.',
        );
      }

      // Process uploaded files into a JSON structure
      const uploadedFiles = {};
      if (files && files.length > 0) {
        files.forEach((file) => {
          uploadedFiles[file.fieldname] = file.filename;
        });
      }

      // Create Pendaftar
      const pendaftar = await this.prisma.pendaftarPpdb.create({
        data: {
          sekolah_id: sekolahId,
          ppdb_id: Number(ppdb_id),
          ppdb_jalur_id: ppdb_jalur_id ? Number(ppdb_jalur_id) : null,
          name,
          nem,
          nisn: nisnNormalized,
          email: emailNormalized,
          status_lulus: 'pending',
          data: data ? JSON.parse(data) : undefined,
          files: Object.keys(uploadedFiles).length > 0 ? uploadedFiles : undefined,
        },
      });

      return {
        message: 'Registration successful',
        data: pendaftar,
      };
    } catch (error) {
      await this.removeUploadedFiles(files);

      if (error instanceof HttpException) throw error;

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'NISN atau email sudah terdaftar pada periode PPDB ini.',
        );
      }

      throw new BadRequestException(error.message || 'Registration failed');
    }
  }

  async checkStatus(checkStatusDto: CheckStatusDto) {
    const { sekolah_id, ppdb_id, nem } = checkStatusDto;

    const pendaftar = await this.prisma.pendaftarPpdb.findFirst({
      where: {
        sekolah_id: Number(sekolah_id),
        ppdb_id: Number(ppdb_id),
        nem: nem,
      },
      include: {
        ppdbJalur: true,
      },
    });

    if (!pendaftar) {
      throw new BadRequestException(
        'Data pendaftaran tidak ditemukan. Pastikan NEM sesuai dengan yang didaftarkan.',
      );
    }

    return {
      message: 'Status found',
      data: {
        name: pendaftar.name,
        status_lulus: pendaftar.status_lulus,
        jalur: pendaftar.ppdbJalur?.name || 'Umum',
      },
    };
  }

  private async removeUploadedFiles(files?: Array<Express.Multer.File>) {
    if (!files || files.length === 0) return;

    await Promise.all(
      files.map(async (file) => {
        try {
          await unlink(join(process.cwd(), file.path));
        } catch {
          // Best-effort cleanup; abaikan bila file sudah tidak ada.
        }
      }),
    );
  }
}
