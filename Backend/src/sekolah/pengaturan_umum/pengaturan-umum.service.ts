import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdatePengaturanUmumDto } from './dto/update.dto';
import { PengaturanUmumEntity } from './entities/pengaturan-umum.entity';

@Injectable()
export class PengaturanUmumService {
  private readonly uploadBasePath = './uploads/sekolah';

  constructor(private prisma: PrismaService) {}

  private getSekolahPath(type: 'logo' | 'icon'): string {
    const dirPath = path.join(this.uploadBasePath, type);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return dirPath;
  }

  private async processAndSaveImage(
    file: Express.Multer.File,
    type: 'logo' | 'icon',
  ): Promise<{ filename: string }> {
    const dirPath = this.getSekolahPath(type);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);

    if (type === 'icon') {
      const filename = `${uniqueSuffix}.png`;
      const filePath = path.join(dirPath, filename);
      await sharp(file.buffer)
        .resize({ width: 256, height: 256, fit: 'cover' })
        .png()
        .toFile(filePath);
      return { filename };
    } else {
      const filename = `${uniqueSuffix}.webp`;
      const filePath = path.join(dirPath, filename);
      await sharp(file.buffer)
        .resize({ width: 500, height: 500, fit: 'cover' })
        .webp({ quality: 80 })
        .toFile(filePath);
      return { filename };
    }
  }

  private async deleteFile(fileUrl: string, type: 'logo' | 'icon') {
    try {
      if (!fileUrl) return;
      const basename = path.basename(fileUrl);
      const dirPath = this.getSekolahPath(type);
      const filePath = path.join(dirPath, basename);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      console.error(`Gagal menghapus ${type}:`, error);
    }
  }

  async findOne(sekolah_id: number): Promise<any> {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id: sekolah_id },
      });

      if (!sekolah) {
        throw new NotFoundException(
          `Sekolah dengan ID ${sekolah_id} tidak ditemukan`,
        );
      }

      if (sekolah.password) {
        delete (sekolah as any).password;
      }

      return plainToInstance(PengaturanUmumEntity, sekolah);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil detail pengaturan umum',
      );
    }
  }

  async update(
    sekolah_id: number,
    dto: UpdatePengaturanUmumDto,
    logoFile?: Express.Multer.File,
    iconFile?: Express.Multer.File,
  ): Promise<any> {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id: sekolah_id },
      });

      if (!sekolah) {
        throw new NotFoundException(
          `Sekolah dengan ID ${sekolah_id} tidak ditemukan`,
        );
      }

      const data: any = {};

      if (dto.name !== undefined) data.name = dto.name;
      if (dto.alamat !== undefined) data.alamat = dto.alamat;
      else if (dto.address !== undefined) data.alamat = dto.address;
      if (dto.latitude !== undefined) data.latitude = dto.latitude;
      if (dto.longitude !== undefined) data.longitude = dto.longitude;
      if (dto.attendance_radius !== undefined)
        data.attendance_radius = dto.attendance_radius;
      if (dto.kabupaten_kota !== undefined)
        data.kabupaten_kota = dto.kabupaten_kota;
      if (dto.access_token !== undefined) data.access_token = dto.access_token;
      if (dto.refresh_token !== undefined)
        data.refresh_token = dto.refresh_token;

      if (dto.primary_color !== undefined || dto.secondary_color !== undefined) {
        const currentMeta = (sekolah.meta as Record<string, any>) || {};
        const currentColors = currentMeta.colors || {};
        
        data.meta = {
          ...currentMeta,
          colors: {
            ...currentColors,
            ...(dto.primary_color !== undefined && { primary: dto.primary_color }),
            ...(dto.secondary_color !== undefined && { secondary: dto.secondary_color }),
          }
        };
      }

      if (logoFile) {
        if (sekolah.logo) {
          await this.deleteFile(sekolah.logo, 'logo');
        }
        const { filename } = await this.processAndSaveImage(logoFile, 'logo');
        data.logo = `${filename}`;
      }

      if (iconFile) {
        if (sekolah.icon) {
          await this.deleteFile(sekolah.icon, 'icon');
        }
        const { filename } = await this.processAndSaveImage(iconFile, 'icon');
        data.icon = `${filename}`;
      }

      const updated = await this.prisma.sekolah.update({
        where: { id: sekolah_id },
        data,
      });

      if (updated.password) {
        delete (updated as any).password;
      }

      return plainToInstance(PengaturanUmumEntity, updated);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data sekolah');
    }
  }
}
