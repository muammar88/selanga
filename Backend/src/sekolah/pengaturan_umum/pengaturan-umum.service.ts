import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import fs from 'fs';
import path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdatePengaturanUmumDto } from './dto/update.dto';
import { PengaturanUmumEntity } from './entities/pengaturan-umum.entity';

@Injectable()
export class PengaturanUmumService {
  private readonly uploadBasePath = path.join(
    process.cwd(),
    'uploads',
    'sekolah',
  );

  constructor(private prisma: PrismaService) {}

  private getSekolahPath(field: string, sekolah_id?: number): string {
    const dirPath = sekolah_id
      ? path.join(this.uploadBasePath, sekolah_id.toString(), field)
      : path.join(this.uploadBasePath, field);

    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return dirPath;
  }

  private async processAndSaveImage(
    field: string,
    file: Express.Multer.File,
    sekolah_id?: number,
  ): Promise<{ filename: string }> {
    const dirPath = this.getSekolahPath(field, sekolah_id);

    if (sekolah_id && field === 'hero_image' && fs.existsSync(dirPath)) {
      const existingFiles = fs.readdirSync(dirPath);
      for (const existingFile of existingFiles) {
        try {
          fs.unlinkSync(path.join(dirPath, existingFile));
        } catch (err) {
          console.error(`Gagal menghapus file lama di ${field}:`, err);
        }
      }
    }

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const filename = `${uniqueSuffix}${ext}`;
    const filePath = path.join(dirPath, filename);    fs.writeFileSync(filePath, file.buffer);
    return { filename };
  }

  private async deleteFile(
    field: string,
    fileUrl: string,
    sekolah_id?: number,
  ) {
    try {
      if (!fileUrl) return;
      const filename = path.basename(fileUrl);
      const dirPath = this.getSekolahPath(field, sekolah_id);
      const filePath = path.join(dirPath, filename);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      console.error(`Gagal menghapus file ${field}:`, error);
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
      if (dto.tagline !== undefined) data.tagline = dto.tagline;
      if (dto.description !== undefined) data.description = dto.description;
      if (dto.access_token !== undefined && dto.access_token !== '') data.access_token = dto.access_token;
      if (dto.timezone !== undefined) data.timezone = dto.timezone;
      if (dto.refresh_token !== undefined && dto.refresh_token !== '')
        data.refresh_token = dto.refresh_token;

      if (dto.primary_color !== undefined) data.primary_color = dto.primary_color;
      if (dto.secondary_color !== undefined)
        data.secondary_color = dto.secondary_color;

      if (dto.facebook_url !== undefined) data.facebook_url = dto.facebook_url;
      if (dto.instagram_url !== undefined) data.instagram_url = dto.instagram_url;
      if (dto.youtube_url !== undefined) data.youtube_url = dto.youtube_url;
      if (dto.twitter_url !== undefined) data.twitter_url = dto.twitter_url;
      if (dto.tiktok_url !== undefined) data.tiktok_url = dto.tiktok_url;
      if (dto.whatsapp_number !== undefined)
        data.whatsapp_number = dto.whatsapp_number;
      if (dto.operational_hours !== undefined)
        data.operational_hours = dto.operational_hours;

      if (logoFile) {
        if (sekolah.logo && !sekolah.logo.includes('default.webp')) {
          await this.deleteFile('logo', sekolah.logo, sekolah_id);
        }
        const { filename } = await this.processAndSaveImage(
          'logo',
          logoFile,
          sekolah_id,
        );
        data.logo = `/public/sekolah/${sekolah_id}/logo/${filename}`;
      }

      if (iconFile) {
        if (sekolah.icon && !sekolah.icon.includes('default.webp')) {
          await this.deleteFile('icon', sekolah.icon, sekolah_id);
        }
        const { filename } = await this.processAndSaveImage(
          'icon',
          iconFile,
          sekolah_id,
        );
        data.icon = `/public/sekolah/${sekolah_id}/icon/${filename}`;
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
      console.error('Error updating sekolah:', error);
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data sekolah');
    }
  }

  async updateMeta(
    sekolah_id: number,
    metaPayload: Record<string, any>,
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

      const currentMeta = (sekolah.meta as Record<string, any>) || {};

      // Deep merge logic for top-level keys like 'hero', 'colors', 'prestasi'
      const updatedMeta = { ...currentMeta };
      for (const key in metaPayload) {
        if (
          typeof metaPayload[key] === 'object' &&
          metaPayload[key] !== null &&
          !Array.isArray(metaPayload[key])
        ) {
          updatedMeta[key] = {
            ...(updatedMeta[key] || {}),
            ...metaPayload[key],
          };
        } else {
          updatedMeta[key] = metaPayload[key];
        }
      }
      // Sync description if hero.subheadline is present
      const description = updatedMeta.hero?.subheadline;

      // REMOVE subheadline from JSON meta to keep it clean (unified with description column)
      if (updatedMeta.hero) {
        delete updatedMeta.hero.subheadline;
      }

      const updated = await this.prisma.sekolah.update({
        where: { id: sekolah_id },
        data: {
          meta: updatedMeta,
          ...(description !== undefined && { description }),
        },
      });

      if (updated.password) delete (updated as any).password;
      return plainToInstance(PengaturanUmumEntity, updated);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui meta sekolah');
    }
  }

  async uploadHero(
    sekolah_id: number,
    file: Express.Multer.File,
  ): Promise<{ url: string }> {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id: sekolah_id },
      });

      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      const currentMeta = (sekolah.meta as Record<string, any>) || {};
      const currentHero = currentMeta.hero || {};

      const { filename } = await this.processAndSaveImage(
        'hero_image',
        file,
        sekolah_id,
      );
      const fileUrl = `/public/sekolah/${sekolah_id}/hero_image/${filename}`;
      // Update meta in DB
      await this.prisma.sekolah.update({
        where: { id: sekolah_id },
        data: {
          meta: {
            ...currentMeta,
            hero: {
              ...currentHero,
              hero_image: fileUrl,
            },
          },
        },
      });

      return { url: fileUrl };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal upload gambar hero');
    }
  }
}
