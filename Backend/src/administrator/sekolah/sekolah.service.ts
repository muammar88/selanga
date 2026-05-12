import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateSekolahDto } from './dto/create-sekolah.dto';
import { UpdateSekolahDto } from './dto/update-sekolah.dto';
import { Sekolah } from './entities/sekolah.entity';

import * as bcrypt from 'bcrypt';
import crypto from 'crypto';
import * as fs from 'fs';
import moment from 'moment';
import 'moment/locale/id';
import * as path from 'path';

moment.locale('id');

@Injectable()
export class SekolahService {
  constructor(private prisma: PrismaService) {}

  private getUploadPath(sekolahId: number, type: 'logo' | 'icon'): string {
    const uploadPath = path.join(
      process.cwd(),
      'uploads',
      'sekolah',
      sekolahId.toString(),
      type,
    );
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    return uploadPath;
  }

  private async saveFile(
    sekolahId: number,
    file: Express.Multer.File,
    type: 'logo' | 'icon' = 'logo',
  ): Promise<string> {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const filename = `${uniqueSuffix}${ext}`;
    const dirPath = this.getUploadPath(sekolahId, type);
    const filePath = path.join(dirPath, filename);

    await fs.promises.writeFile(filePath, file.buffer);
    return `/public/sekolah/${sekolahId}/${type}/${filename}`;
  }

  private async deleteFile(fileUrl: string) {
    if (!fileUrl || fileUrl.startsWith('http')) return;
    try {
      const filePath = path.join(
        process.cwd(),
        'uploads',
        fileUrl.replace('/public/', ''),
      );
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      console.error('Gagal menghapus file:', error);
    }
  }

  async findAll(
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where = search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { username: { contains: search, mode: 'insensitive' as const } },
              { alamat: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {};

      const [sekolahs, total] = await Promise.all([
        this.prisma.sekolah.findMany({
          where,
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.sekolah.count({ where }),
      ]);

      return {
        data: {
          list: sekolahs.map((sekolah) => ({
            id: sekolah.id,
            uuid: sekolah.uuid,
            name: sekolah.name,
            logo: sekolah.logo,
            theme_path: sekolah.theme_path,
            alamat: sekolah.alamat,
            username: sekolah.username,
            subscription: {
              subscription_start_at:
                sekolah.subscription_start_at instanceof Date
                  ? moment(sekolah.subscription_start_at).format(
                      'YYYY-MM-DD HH:mm:ss',
                    )
                  : null,
              subscription_end_at:
                sekolah.subscription_end_at instanceof Date
                  ? moment(sekolah.subscription_end_at).format(
                      'YYYY-MM-DD HH:mm:ss',
                    )
                  : null,
            },
          })),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data sekolah');
    }
  }

  async findOne(id: number): Promise<Sekolah> {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { id },
      });

      if (!sekolah) {
        throw new NotFoundException(`Sekolah dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(Sekolah, sekolah);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail sekolah');
    }
  }

  async create(
    createSekolahDto: CreateSekolahDto,
    file?: Express.Multer.File,
  ): Promise<Sekolah> {
    try {
      const generateToken = () => crypto.randomBytes(32).toString('hex');

      const existing = await this.prisma.sekolah.findFirst({
        where: { username: createSekolahDto.username },
      });

      if (existing) {
        throw new ConflictException('Username sudah digunakan');
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(createSekolahDto.password, salt);

      let filename = createSekolahDto.logo;
      const startDate = moment();
      const endDate = startDate
        .clone()
        .add(createSekolahDto.waktu_berlangganan, 'months');

      let sekolah = await this.prisma.sekolah.create({
        data: {
          site_id: createSekolahDto.site_id,
          name: createSekolahDto.name,
          alamat: createSekolahDto.alamat,
          logo: filename, // will be updated if file exists
          username: createSekolahDto.username,
          theme_path: 'default',
          jwt_secret_sekolah: generateToken(),
          jwt_secret_expires_sekolah: '1d',
          jwt_refresh_secret_sekolah: generateToken(),
          jwt_refresh_secret_expires_sekolah: '7d',
          subscription_start_at: startDate.toDate(),
          subscription_end_at: endDate.toDate(),
          password: hashedPassword,
        },
      });

      if (file) {
        filename = await this.saveFile(sekolah.id, file);
        sekolah = await this.prisma.sekolah.update({
          where: { id: sekolah.id },
          data: { logo: filename },
        });
      }

      return plainToInstance(Sekolah, sekolah);
    } catch (error) {
      if (error instanceof ConflictException) throw error;

      throw new InternalServerErrorException('Gagal membuat data sekolah');
    }
  }

  async update(
    sekolah: Sekolah,
    updateSekolahDto: UpdateSekolahDto,
    file?: Express.Multer.File,
  ): Promise<Sekolah> {
    try {
      const { waktu_berlangganan, ...rest } = updateSekolahDto;

      const data: Prisma.SekolahUpdateInput = { ...rest };

      if (
        updateSekolahDto.username &&
        updateSekolahDto.username !== sekolah.username
      ) {
        const existing = await this.prisma.sekolah.findFirst({
          where: {
            username: updateSekolahDto.username,
            id: { not: sekolah.id },
          },
        });

        if (existing) {
          throw new ConflictException(
            `Username '${updateSekolahDto.username}' sudah digunakan oleh sekolah lain`,
          );
        }
      }

      // hash password jika diubah
      if (updateSekolahDto.password) {
        const salt = await bcrypt.genSalt(10);
        data.password = await bcrypt.hash(updateSekolahDto.password, salt);
      }

      // upload logo baru
      if (file) {
        if (sekolah.logo && !sekolah.logo.includes('default.webp')) {
          await this.deleteFile(sekolah.logo);
        }

        data.logo = await this.saveFile(sekolah.id, file);
      }

      // perhitungan subscription
      if (waktu_berlangganan && waktu_berlangganan > 0) {
        const startDate = sekolah.subscription_end_at
          ? moment(sekolah.subscription_end_at)
          : moment();

        const endDate = startDate.clone().add(waktu_berlangganan, 'months');

        data.subscription_start_at = startDate.toDate();
        data.subscription_end_at = endDate.toDate();
      }

      const updated = await this.prisma.sekolah.update({
        where: { id: sekolah.id },
        data,
      });

      return plainToInstance(Sekolah, updated);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data sekolah');
    }
  }

  async updateMeta(
    sekolah: Sekolah,
    meta: Record<string, any>,
  ): Promise<Sekolah> {
    try {
      // Sync description if hero.subheadline is present
      const description = meta.hero?.subheadline;

      // REMOVE subheadline from JSON meta to keep it clean (unified with description column)
      if (meta.hero) {
        delete meta.hero.subheadline;
      }

      const updated = await this.prisma.sekolah.update({
        where: { id: sekolah.id },
        data: {
          meta,
          ...(description !== undefined && { description }),
        },
      });
      return plainToInstance(Sekolah, updated);
    } catch (error) {
      throw new InternalServerErrorException('Gagal memperbarui meta sekolah');
    }
  }

  async remove(sekolah: Sekolah): Promise<void> {
    try {
      if (sekolah.logo && sekolah.logo != 'default.webp') {
        await this.deleteFile(sekolah.logo);
      }
      await this.prisma.sekolah.delete({
        where: { id: sekolah.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data sekolah');
    }
  }
}
