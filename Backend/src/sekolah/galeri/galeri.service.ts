import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import fs from 'fs';
import moment from 'moment';
import 'moment/locale/id';
import path from 'path';
import sharp from 'sharp';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateGaleriDto } from './dto/create.dto';
import { UpdateGaleriDto } from './dto/update.dto';
import { GaleriEntity } from './entities/galeri.entity';

moment.locale('id');

@Injectable()
export class GaleriService {
  private readonly uploadBasePath = './uploads/sekolah';

  constructor(private prisma: PrismaService) {}

  private getSekolahGalleryPath(sekolah_id: number): string {
    const dirPath = path.join(
      this.uploadBasePath,
      sekolah_id.toString(),
      'gallery',
    );
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return dirPath;
  }

  private async processAndSaveImage(
    file: Express.Multer.File,
    sekolah_id: number,
  ): Promise<{ filename: string; size: number }> {
    const dirPath = this.getSekolahGalleryPath(sekolah_id);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const filename = `galeri-${uniqueSuffix}.webp`;
    const filePath = path.join(dirPath, filename);

    const outputInfo = await sharp(file.buffer)
      .resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(filePath);

    return { filename, size: outputInfo.size };
  }

  private async deleteFile(filename: string, sekolah_id: number) {
    const dirPath = this.getSekolahGalleryPath(sekolah_id);
    const filePath = path.join(dirPath, filename);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: GaleriEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.GalleryWhereInput = {
        sekolah_id,
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' as const } },
                {
                  description: {
                    contains: search,
                    mode: 'insensitive' as const,
                  },
                },
              ],
            }
          : {}),
      };

      const [records, total] = await Promise.all([
        this.prisma.gallery.findMany({
          where,
          include: {
            imagePhoto: true,
          },
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.gallery.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(GaleriEntity, records),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data galeri');
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<GaleriEntity> {
    try {
      const rec = await this.prisma.gallery.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
        include: {
          imagePhoto: true,
        },
      });

      if (!rec) {
        throw new NotFoundException(`Galeri dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(GaleriEntity, rec);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail galeri');
    }
  }

  async create(
    sekolah_id: number,
    createGaleriDto: CreateGaleriDto,
    files: Express.Multer.File[],
  ): Promise<GaleriEntity> {
    try {
      const { galeri_name, galeri_desc, photo_names, photo_descs } =
        createGaleriDto;

      const namesArray = Array.isArray(photo_names)
        ? photo_names
        : photo_names
          ? [photo_names]
          : [];
      const descsArray = Array.isArray(photo_descs)
        ? photo_descs
        : photo_descs
          ? [photo_descs]
          : [];

      // Create Gallery first
      const gallery = await this.prisma.gallery.create({
        data: {
          sekolah_id,
          title: galeri_name,
          description: galeri_desc || '',
        },
      });

      // Process and save files
      if (files && files.length > 0) {
        const imagePhotosData: Prisma.ImagePhotoCreateManyInput[] = [];
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const { filename, size } = await this.processAndSaveImage(
            file,
            sekolah_id,
          );

          imagePhotosData.push({
            gallery_id: gallery.id,
            file_name: filename,
            file_path: `/public/sekolah/${sekolah_id}/gallery/${filename}`,
            mime_type: 'image/webp',
            size: size,
            name: namesArray[i] || `Foto ${i + 1}`,
            description: descsArray[i] || '',
          });
        }

        if (imagePhotosData.length > 0) {
          await this.prisma.imagePhoto.createMany({
            data: imagePhotosData,
          });
        }
      }

      return this.findOne(gallery.id);
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal membuat data galeri');
    }
  }

  async update(
    sekolah_id: number,
    rec: GaleriEntity,
    updateGaleriDto: UpdateGaleriDto,
    files: Express.Multer.File[],
  ): Promise<GaleriEntity> {
    try {
      const {
        galeri_name,
        galeri_desc,
        photo_names,
        photo_descs,
        deleted_photo_ids,
      } = updateGaleriDto;

      // Update Gallery
      await this.prisma.gallery.update({
        where: { id: rec.id },
        data: {
          ...(galeri_name ? { title: galeri_name } : {}),
          ...(galeri_desc !== undefined ? { description: galeri_desc } : {}),
        },
      });

      // Delete requested photos
      if (deleted_photo_ids) {
        const idsToDelete = Array.isArray(deleted_photo_ids)
          ? deleted_photo_ids.map(Number)
          : [Number(deleted_photo_ids)];

        const photosToDelete = await this.prisma.imagePhoto.findMany({
          where: {
            id: { in: idsToDelete },
            gallery_id: rec.id, // Pastikan hanya foto dari galeri ini
          },
        });

        for (const photo of photosToDelete) {
          await this.deleteFile(photo.file_name, sekolah_id);
        }

        await this.prisma.imagePhoto.deleteMany({
          where: {
            id: { in: photosToDelete.map((p) => p.id) },
          },
        });
      }

      // Add new files
      if (files && files.length > 0) {
        const namesArray = Array.isArray(photo_names)
          ? photo_names
          : photo_names
            ? [photo_names]
            : [];
        const descsArray = Array.isArray(photo_descs)
          ? photo_descs
          : photo_descs
            ? [photo_descs]
            : [];

        const imagePhotosData: Prisma.ImagePhotoCreateManyInput[] = [];
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const { filename, size } = await this.processAndSaveImage(
            file,
            sekolah_id,
          );

          imagePhotosData.push({
            gallery_id: rec.id,
            file_name: filename,
            file_path: `/public/sekolah/${sekolah_id}/gallery/${filename}`,
            mime_type: 'image/webp',
            size: size,
            name: namesArray[i] || `Foto Tambahan ${i + 1}`,
            description: descsArray[i] || '',
          });
        }

        if (imagePhotosData.length > 0) {
          await this.prisma.imagePhoto.createMany({
            data: imagePhotosData,
          });
        }
      }

      return this.findOne(rec.id);
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal memperbarui data galeri');
    }
  }

  async remove(sekolah_id: number, rec: GaleriEntity): Promise<void> {
    try {
      const photos = await this.prisma.imagePhoto.findMany({
        where: { gallery_id: rec.id },
      });

      for (const photo of photos) {
        await this.deleteFile(photo.file_name, sekolah_id);
      }

      // Hapus photos (cascade seharusnya bisa, tapi kita hapus manual untuk aman)
      await this.prisma.imagePhoto.deleteMany({
        where: { gallery_id: rec.id },
      });

      await this.prisma.gallery.delete({
        where: { id: rec.id },
      });
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal menghapus data galeri');
    }
  }
}
