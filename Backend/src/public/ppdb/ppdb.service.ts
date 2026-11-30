import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { lockWritableSchool } from 'src/common/service/school-tenant-policy';
import { CheckStatusDto } from './dto/check-status.dto';
import { RegisterPpdbDto } from './dto/register-ppdb.dto';
import { PPDB_FILE_FIELD } from './ppdb-file.security';
import { PpdbStorageService } from './ppdb-storage.service';
import { PpdbRegistrationWindowService } from './ppdb-registration-window.service';

@Injectable()
export class PpdbPublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: PpdbStorageService,
    private readonly registrationWindow: PpdbRegistrationWindowService,
  ) {}

  async register(
    uuid: string,
    registerDto: RegisterPpdbDto,
    files: Array<Express.Multer.File>,
  ) {
    try {
      return await this.registerInternal(uuid, registerDto, files);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Pendaftaran gagal diproses. Silakan coba lagi.',
      );
    }
  }

  private async registerInternal(
    uuid: string,
    registerDto: RegisterPpdbDto,
    files: Array<Express.Multer.File>,
  ) {
    const { sekolah_id, ppdb_id, ppdb_jalur_id, name, nem, data } = registerDto;

    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true, deletion_requested_at: true },
    });

    if (!sekolah || sekolah.deletion_requested_at) {
      throw new NotFoundException('Sekolah tidak ditemukan.');
    }

    if (Number(sekolah_id) !== sekolah.id) {
      throw new BadRequestException(
        'Identitas sekolah pada formulir tidak sesuai dengan halaman pendaftaran.',
      );
    }

    const ppdb = await this.registrationWindow.assertOpen(
      sekolah.id,
      Number(ppdb_id),
    );

    if (ppdb_jalur_id !== undefined && ppdb_jalur_id !== null) {
      const jalur = await this.prisma.ppdbJalur.findFirst({
        where: {
          id: Number(ppdb_jalur_id),
          ppdb_id: ppdb.id,
        },
        select: { id: true },
      });

      if (!jalur) {
        throw new BadRequestException(
          'Jalur pendaftaran tidak ditemukan pada periode PPDB ini.',
        );
      }
    }

    const existingPendaftar = await this.prisma.pendaftarPpdb.findFirst({
      where: {
        sekolah_id: sekolah.id,
        ppdb_id: ppdb.id,
        nem,
      },
      select: { id: true },
    });

    if (existingPendaftar) {
      throw new BadRequestException(
        'Anda sudah pernah mendaftar pada periode PPDB ini menggunakan NEM tersebut.',
      );
    }

    let parsedData: Prisma.InputJsonValue | undefined;
    if (data !== undefined && data !== '') {
      let parsed: unknown;
      try {
        parsed = JSON.parse(data);
      } catch {
        throw new BadRequestException(
          'Data formulir tidak berisi JSON yang valid.',
        );
      }

      if (
        parsed === null ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
      ) {
        throw new BadRequestException('Data formulir harus berupa objek JSON.');
      }
      parsedData = parsed as Prisma.InputJsonValue;
    }

    try {
      const pendaftar = await this.prisma.$transaction(async (tx) => {
        await lockWritableSchool(tx, sekolah.id);
        const duplicateAfterLock = await tx.pendaftarPpdb.findFirst({
          where: {
            sekolah_id: sekolah.id,
            ppdb_id: ppdb.id,
            nem,
          },
          select: { id: true },
        });
        if (duplicateAfterLock) {
          throw new BadRequestException(
            'Anda sudah pernah mendaftar pada periode PPDB ini menggunakan NEM tersebut.',
          );
        }
        // Signature checks complete for every file before the first write.
        const storedFilenames = await this.storage.saveValidatedFiles(
          files || [],
        );
        const uploadedFiles =
          storedFilenames.length > 0
            ? ({
                [PPDB_FILE_FIELD]: storedFilenames,
              } satisfies Prisma.InputJsonObject)
            : undefined;
        try {
          return await tx.pendaftarPpdb.create({
            data: {
              sekolah_id: sekolah.id,
              ppdb_id: ppdb.id,
              ppdb_jalur_id:
                ppdb_jalur_id !== undefined && ppdb_jalur_id !== null
                  ? Number(ppdb_jalur_id)
                  : null,
              name,
              nem,
              status_lulus: 'pending',
              data: parsedData,
              files: uploadedFiles,
            },
          });
        } catch (error) {
          await this.storage.removeFiles(storedFilenames);
          throw error;
        }
      });

      return {
        message: 'Pendaftaran berhasil',
        data: {
          id: pendaftar.id,
          name: pendaftar.name,
          nem: pendaftar.nem,
          status_lulus: pendaftar.status_lulus,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Pendaftaran gagal disimpan. Silakan coba lagi.',
      );
    }
  }

  async checkStatus(uuid: string, checkStatusDto: CheckStatusDto) {
    const { sekolah_id, ppdb_id, nem } = checkStatusDto;

    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true, deletion_requested_at: true },
    });
    if (!sekolah || sekolah.deletion_requested_at) {
      throw new NotFoundException('Sekolah tidak ditemukan.');
    }
    if (Number(sekolah_id) !== sekolah.id) {
      throw new BadRequestException(
        'Identitas sekolah pada form tidak sesuai dengan halaman pengecekan.',
      );
    }

    const pendaftar = await this.prisma.pendaftarPpdb.findFirst({
      where: {
        sekolah_id: sekolah.id,
        ppdb_id: Number(ppdb_id),
        nem,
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
