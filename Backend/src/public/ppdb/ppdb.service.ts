import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { RegisterPpdbDto } from './dto/register-ppdb.dto';
import { CheckStatusDto } from './dto/check-status.dto';

@Injectable()
export class PpdbPublicService {
  constructor(private readonly prisma: PrismaService) {}

  async register(
    registerDto: RegisterPpdbDto,
    files: Array<Express.Multer.File>,
  ) {
    try {
      const { sekolah_id, ppdb_id, ppdb_jalur_id, name, nem, data } = registerDto;

      // Ensure PPDB is active
      const ppdb = await this.prisma.ppdb.findUnique({
        where: { id: Number(ppdb_id) },
      });

      if (!ppdb || !ppdb.active) {
        throw new BadRequestException('PPDB period is not active or not found.');
      }

      // Check for duplicate NEM in the same PPDB period
      const existingPendaftar = await this.prisma.pendaftarPpdb.findFirst({
        where: {
          sekolah_id: Number(sekolah_id),
          ppdb_id: Number(ppdb_id),
          nem: nem,
        },
      });

      if (existingPendaftar) {
        throw new BadRequestException(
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
          sekolah_id: Number(sekolah_id),
          ppdb_id: Number(ppdb_id),
          ppdb_jalur_id: ppdb_jalur_id ? Number(ppdb_jalur_id) : null,
          name,
          nem,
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
}
