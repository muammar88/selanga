import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateSekolahDto } from './dto/create-sekolah.dto';
import { UpdateSekolahDto } from './dto/update-sekolah.dto';
import { Sekolah } from './entities/sekolah.entity';

import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class SekolahService {
  private readonly uploadPath = './uploads/sekolah';

  constructor(private prisma: PrismaService) {
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }
  }

  private async saveFile(file: Express.Multer.File): Promise<string> {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const filename = `logo-${uniqueSuffix}${ext}`;
    const filePath = path.join(this.uploadPath, filename);

    await fs.promises.writeFile(filePath, file.buffer);
    return filename;
  }

  private async deleteFile(filename: string) {
    const filePath = path.join(this.uploadPath, filename);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }

  async findAll(
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: Sekolah[]; total: number }> {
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
        data: plainToInstance(Sekolah, sekolahs),
        total,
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
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(createSekolahDto.password, salt);

      let filename = createSekolahDto.logo;
      if (file) {
        filename = await this.saveFile(file);
      }

      const sekolah = await this.prisma.sekolah.create({
        data: {
          name: createSekolahDto.name,
          alamat: createSekolahDto.alamat,
          logo: filename,
          username: createSekolahDto.username,
          password: hashedPassword,
        },
      });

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
      const data = { ...updateSekolahDto };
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

      if (updateSekolahDto.password) {
        const salt = await bcrypt.genSalt(10);
        data.password = await bcrypt.hash(updateSekolahDto.password, salt);
      }

      if (file) {
        if (sekolah.logo) {
          await this.deleteFile(sekolah.logo);
        }
        data.logo = await this.saveFile(file);
      }

      const updated = await this.prisma.sekolah.update({
        where: { id: sekolah.id },
        data: data,
      });

      return plainToInstance(Sekolah, updated);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data sekolah');
    }
  }

  async remove(sekolah: Sekolah): Promise<void> {
    try {
      if (sekolah.logo) {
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
