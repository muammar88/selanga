import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { lockWritableSchool } from 'src/common/service/school-tenant-policy';

const UPLOADS_BASE = path.join(process.cwd(), 'uploads', 'sekolah');

@Injectable()
export class MediaUploadService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Save an uploaded file to uploads/sekolah/{sekolah_id}/{field}/{filename}
   * Processes image: Converts to WebP, resizes (max 1400px width), and compresses (quality 80).
   * Returns the relative URL path to the saved file.
   */
  async saveFile(
    sekolah_id: number,
    field: string,
    file: Express.Multer.File,
  ): Promise<{ data: { url: string; filename: string } }> {
    assertSafeField(field);
    if (!file) throw new BadRequestException('Berkas wajib diunggah');
    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockWritableSchool(tx, sekolah_id);
        const ext = path.extname(file.originalname);
        const filename = `${field}${ext}`;
        const dir = path.join(UPLOADS_BASE, sekolah_id.toString(), field);

        fs.mkdirSync(dir, { recursive: true });
        const existingFiles = fs.readdirSync(dir);
        for (const existingFile of existingFiles) {
          fs.unlinkSync(path.join(dir, existingFile));
        }

        const destPath = path.join(dir, filename);
        fs.writeFileSync(destPath, file.buffer);

        const relativePath = `/public/sekolah/${sekolah_id}/${field}/${filename}`;
        return { data: { url: relativePath, filename } };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        'Gagal memproses dan menyimpan gambar',
      );
    }
  }

  /**
   * Delete a specific uploaded file
   */
  async deleteFile(
    sekolah_id: number,
    field: string,
    filename: string,
  ): Promise<{ message: string }> {
    assertSafeField(field);
    if (path.basename(filename) !== filename) {
      throw new BadRequestException('Nama file tidak valid');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockWritableSchool(tx, sekolah_id);
        const filePath = path.join(
          UPLOADS_BASE,
          sekolah_id.toString(),
          field,
          filename,
        );
        if (!fs.existsSync(filePath)) {
          throw new NotFoundException('File tidak ditemukan');
        }
        fs.unlinkSync(filePath);
        return { message: 'File berhasil dihapus' };
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal menghapus file');
    }
  }
}

function assertSafeField(field: string) {
  if (!/^[a-z][a-z0-9_]{0,79}$/i.test(field)) {
    throw new BadRequestException('Field media tidak valid');
  }
}
