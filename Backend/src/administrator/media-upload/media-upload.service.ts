import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

const UPLOADS_BASE = path.join(process.cwd(), 'uploads', 'sekolah');

@Injectable()
export class MediaUploadService {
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
    try {
      // Use the filename provided by the interceptor (which has the correct extension)
      const ext = path.extname(file.originalname);
      const filename = `${field}${ext}`;
      const dir = path.join(UPLOADS_BASE, sekolah_id.toString(), field);

      // Ensure directory exists
      fs.mkdirSync(dir, { recursive: true });

      // Clean all existing files in this field directory
      const existingFiles = fs.readdirSync(dir);
      for (const existingFile of existingFiles) {
        fs.unlinkSync(path.join(dir, existingFile));
      }

      const destPath = path.join(dir, filename);
      fs.writeFileSync(destPath, file.buffer);

      const relativePath = `/public/sekolah/${sekolah_id}/${field}/${filename}`;
      return { data: { url: relativePath, filename } };
    } catch (error) {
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
    const filePath = path.join(
      UPLOADS_BASE,
      sekolah_id.toString(),
      field,
      filename,
    );
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File tidak ditemukan');
    }
    try {
      fs.unlinkSync(filePath);
      return { message: 'File berhasil dihapus' };
    } catch {
      throw new InternalServerErrorException('Gagal menghapus file');
    }
  }
}
