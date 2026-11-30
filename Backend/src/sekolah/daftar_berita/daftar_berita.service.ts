import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateBeritaDto } from './dto/create-berita.dto';
import { UpdateBeritaDto } from './dto/update-berita.dto';

@Injectable()
export class DaftarBeritaService {
  constructor(private prisma: PrismaService) {}

  private getUploadPath(sekolahId: number): string {
    const uploadPath = path.join(
      process.cwd(),
      'uploads',
      'sekolah',
      sekolahId.toString(),
      'berita',
    );
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    return uploadPath;
  }

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.BeritaWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? {
              OR: [
                {
                  title: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
                {
                  content: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
              ],
            }
          : {}),
      };

      const [berita, total] = await Promise.all([
        this.prisma.berita.findMany({
          where,
          include: {
            berita_tags: {
              include: {
                tag: true,
              },
            },
          },
          orderBy: { created_at: 'desc' },
          skip,
          take: Number(limit),
        }),
        this.prisma.berita.count({
          where,
        }),
      ]);

      // Map thumbnail to include full URL with sekolah_id
      const list = berita.map((b) => ({
        ...b,
        thumbnail_url: b.thumbnail
          ? `/public/sekolah/${b.sekolah_id}/berita/${b.thumbnail}`
          : null,
      }));

      return {
        data: {
          list,
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data berita');
    }
  }

  async findOne(id: number, sekolah_id: number) {
    const berita = await this.prisma.berita.findFirst({
      where: { id, sekolah_id },
      include: {
        berita_tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    if (!berita) throw new NotFoundException('Berita tidak ditemukan');

    return {
      ...berita,
      thumbnail_url: berita.thumbnail
        ? `/public/sekolah/${berita.sekolah_id}/berita/${berita.thumbnail}`
        : null,
    };
  }

  async create(
    uuid: string,
    createBeritaDto: CreateBeritaDto,
    file?: Express.Multer.File,
  ) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
      });

      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      const slug = this.generateSlug(createBeritaDto.title);
      const { tags, is_unggulan, published_at, ...beritaData } =
        createBeritaDto;

      const finalPublishedAt =
        createBeritaDto.status === 'PUBLISHED' && !published_at
          ? new Date()
          : published_at;

      if (is_unggulan) {
        const unggulanBerita = await this.prisma.berita.findMany({
          where: { sekolah_id: sekolah.id, is_unggulan: true },
          orderBy: { created_at: 'asc' },
        });

        if (unggulanBerita.length >= 3) {
          const oldest = unggulanBerita[0];
          await this.prisma.berita.update({
            where: { id: oldest.id },
            data: { is_unggulan: false },
          });
        }
      }

      let thumbnailName: string | null = null;
      if (file) {
        const uploadPath = this.getUploadPath(sekolah.id);
        const fileName = this.newThumbnailFilename(file.originalname);
        thumbnailName = fileName;
        fs.writeFileSync(path.join(uploadPath, fileName), file.buffer);
      }

      return await this.prisma.$transaction(async (tx) => {
        const berita = await tx.berita.create({
          data: {
            ...beritaData,
            is_unggulan: is_unggulan || false,
            published_at: finalPublishedAt,
            thumbnail: thumbnailName,
            slug,
            sekolah_id: sekolah.id,
          },
        });

        if (tags) {
          const tagList = Array.isArray(tags) ? tags : JSON.parse(tags);
          for (const tagInput of tagList) {
            let tagId: number;

            if (typeof tagInput === 'number') {
              const existingTag = await tx.tag.findFirst({
                where: { id: tagInput, sekolah_id: sekolah.id },
                select: { id: true },
              });
              if (!existingTag) {
                throw new BadRequestException(
                  'Tag tidak ditemukan pada sekolah ini',
                );
              }
              tagId = tagInput;
            } else {
              const tag = await tx.tag.upsert({
                where: {
                  sekolah_id_name: {
                    sekolah_id: sekolah.id,
                    name: tagInput,
                  },
                },
                update: {},
                create: {
                  name: tagInput,
                  slug: this.generateSlug(tagInput),
                  sekolah_id: sekolah.id,
                },
              });
              tagId = tag.id;
            }

            await tx.beritaTag.create({
              data: {
                berita_id: berita.id,
                tag_id: tagId,
              },
            });
          }
        }

        return berita;
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal membuat berita');
    }
  }

  async update(
    id: number,
    sekolah_id: number,
    updateBeritaDto: UpdateBeritaDto,
    file?: Express.Multer.File,
  ) {
    try {
      const existing = await this.prisma.berita.findFirst({
        where: { id, sekolah_id },
      });

      if (!existing) throw new NotFoundException('Berita tidak ditemukan');

      const { tags, is_unggulan, published_at, ...beritaData } =
        updateBeritaDto;

      let finalPublishedAt = published_at;
      if (
        updateBeritaDto.status === 'PUBLISHED' &&
        !existing.published_at &&
        !published_at
      ) {
        finalPublishedAt = new Date();
      }

      if (is_unggulan !== undefined && is_unggulan && !existing.is_unggulan) {
        const unggulanBerita = await this.prisma.berita.findMany({
          where: { sekolah_id: existing.sekolah_id, is_unggulan: true },
          orderBy: { created_at: 'asc' },
        });

        if (unggulanBerita.length >= 3) {
          const oldest = unggulanBerita[0];
          await this.prisma.berita.update({
            where: { id: oldest.id },
            data: { is_unggulan: false },
          });
        }
      }

      if (beritaData.title) {
        (beritaData as any).slug = this.generateSlug(beritaData.title);
      }

      let thumbnailName = existing.thumbnail;
      if (file) {
        const uploadPath = this.getUploadPath(existing.sekolah_id);
        // Delete old thumbnail if exists
        if (existing.thumbnail) {
          const oldPath = path.join(uploadPath, existing.thumbnail);
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }
        const fileName = this.newThumbnailFilename(file.originalname);
        thumbnailName = fileName;
        fs.writeFileSync(path.join(uploadPath, fileName), file.buffer);
      }

      return await this.prisma.$transaction(async (tx) => {
        const berita = await tx.berita.update({
          where: { id },
          data: {
            ...beritaData,
            ...(is_unggulan !== undefined ? { is_unggulan } : {}),
            published_at: finalPublishedAt,
            thumbnail: thumbnailName,
          },
        });

        if (tags) {
          const tagList = Array.isArray(tags) ? tags : JSON.parse(tags);
          // Remove old tags
          await tx.beritaTag.deleteMany({
            where: { berita_id: id },
          });

          // Add new tags
          for (const tagInput of tagList) {
            let tagId: number;

            if (typeof tagInput === 'number') {
              const existingTag = await tx.tag.findFirst({
                where: { id: tagInput, sekolah_id: existing.sekolah_id },
                select: { id: true },
              });
              if (!existingTag) {
                throw new BadRequestException(
                  'Tag tidak ditemukan pada sekolah ini',
                );
              }
              tagId = tagInput;
            } else {
              const tag = await tx.tag.upsert({
                where: {
                  sekolah_id_name: {
                    sekolah_id: existing.sekolah_id,
                    name: tagInput,
                  },
                },
                update: {},
                create: {
                  name: tagInput,
                  slug: this.generateSlug(tagInput),
                  sekolah_id: existing.sekolah_id,
                },
              });
              tagId = tag.id;
            }

            await tx.beritaTag.create({
              data: {
                berita_id: berita.id,
                tag_id: tagId,
              },
            });
          }
        }

        return berita;
      });
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Gagal memperbarui berita');
    }
  }

  async remove(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.berita.findFirst({
        where: { id, sekolah_id },
      });

      if (!existing) throw new NotFoundException('Berita tidak ditemukan');

      // Delete thumbnail file
      if (existing.thumbnail) {
        const uploadPath = this.getUploadPath(existing.sekolah_id);
        const filePath = path.join(uploadPath, existing.thumbnail);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }

      return await this.prisma.$transaction(async (tx) => {
        // Delete related tags links first
        await tx.beritaTag.deleteMany({
          where: { berita_id: id },
        });

        return await tx.berita.delete({
          where: { id },
        });
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal menghapus berita');
    }
  }

  async getTags(uuid: string) {
    try {
      const tags = await this.prisma.tag.findMany({
        where: {
          sekolah: {
            uuid,
          },
        },
      });
      return { data: tags };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data tag');
    }
  }

  private generateSlug(text: string): string {
    const baseSlug = text
      .toLowerCase()
      .replace(/[^\w ]+/g, '')
      .replace(/ +/g, '-');
    const randomHash = Math.random().toString(36).substring(2, 8);
    return `${baseSlug}-${randomHash}`;
  }

  private newThumbnailFilename(originalName: string): string {
    const extension = path.extname(path.basename(originalName)).toLowerCase();
    const safeExtension = ['.jpg', '.jpeg', '.png', '.webp'].includes(extension)
      ? extension
      : '.webp';
    return `${randomUUID()}${safeExtension}`;
  }
}
