import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import fs from 'fs';
import path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  SETTINGS_ENCRYPTION_KEY_ENV,
  SETTINGS_ENCRYPTION_KEY_VERSION_ENV,
  SettingsSecretEncryption,
} from '../../common/security/settings-secret-encryption';
import { UpdatePengaturanUmumDto } from './dto/update.dto';
import { PengaturanUmumEntity } from './entities/pengaturan-umum.entity';

@Injectable()
export class PengaturanUmumService {
  private readonly logger = new Logger(PengaturanUmumService.name);
  private readonly uploadBasePath = path.join(
    process.cwd(),
    'uploads',
    'sekolah',
  );

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  private async withSettingsMutationLock<T>(
    sekolah_id: number,
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`
        WITH settings_lock AS MATERIALIZED (
          SELECT pg_advisory_xact_lock(
            hashtext('pengaturan_umum_meta_mutation'),
            hashtext(${sekolah_id.toString()})
          )
        )
        SELECT 1 AS locked
        FROM settings_lock
      `);

      return operation(tx);
    });
  }

  private getEncryption(): SettingsSecretEncryption {
    return new SettingsSecretEncryption(
      this.configService.get<string>(SETTINGS_ENCRYPTION_KEY_ENV),
      this.configService.get<string>(SETTINGS_ENCRYPTION_KEY_VERSION_ENV) ||
        '1',
    );
  }

  private getReplacementSecret(value?: string): string | undefined {
    if (value === undefined) return undefined;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }

  private toResponse(sekolah: {
    name: string | null;
    tagline: string | null;
    logo: string | null;
    icon: string | null;
    alamat: string | null;
    kabupaten_kota: string | null;
    description: string | null;
    timezone: string;
    primary_color: string | null;
    secondary_color: string | null;
    meta: unknown;
    latitude: number | null;
    longitude: number | null;
    attendance_radius: number | null;
    facebook_url: string | null;
    instagram_url: string | null;
    youtube_url: string | null;
    twitter_url: string | null;
    tiktok_url: string | null;
    whatsapp_number: string | null;
    operational_hours: string | null;
    access_token: string | null;
    refresh_token: string | null;
  }): PengaturanUmumEntity {
    return plainToInstance(PengaturanUmumEntity, {
      name: sekolah.name,
      tagline: sekolah.tagline,
      logo: sekolah.logo,
      icon: sekolah.icon,
      alamat: sekolah.alamat,
      kabupaten_kota: sekolah.kabupaten_kota,
      description: sekolah.description,
      timezone: sekolah.timezone,
      primary_color: sekolah.primary_color,
      secondary_color: sekolah.secondary_color,
      meta: sekolah.meta,
      latitude: sekolah.latitude,
      longitude: sekolah.longitude,
      attendance_radius: sekolah.attendance_radius,
      facebook_url: sekolah.facebook_url,
      instagram_url: sekolah.instagram_url,
      youtube_url: sekolah.youtube_url,
      twitter_url: sekolah.twitter_url,
      tiktok_url: sekolah.tiktok_url,
      whatsapp_number: sekolah.whatsapp_number,
      operational_hours: sekolah.operational_hours,
      has_access_token: Boolean(sekolah.access_token?.trim()),
      has_refresh_token: Boolean(sekolah.refresh_token?.trim()),
    });
  }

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
    const filePath = path.join(dirPath, filename);
    fs.writeFileSync(filePath, file.buffer);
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

      return this.toResponse(sekolah);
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
    sidebarBuildingImage?: Express.Multer.File,
    removeSidebarBuildingImage = false,
  ): Promise<any> {
    let newlySavedSidebarBuildingPath: string | null = null;
    try {
      let transactionResult: {
        updated: any;
        sidebarBuildingPathToDelete: string | null;
      };

      try {
        transactionResult = await this.withSettingsMutationLock(
          sekolah_id,
          async (tx) => {
            const sekolah = await tx.sekolah.findUnique({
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
            if (dto.description !== undefined)
              data.description = dto.description;
            if (dto.timezone !== undefined) data.timezone = dto.timezone;
            const accessToken = this.getReplacementSecret(dto.access_token);
            const refreshToken = this.getReplacementSecret(dto.refresh_token);
            if (accessToken) {
              data.access_token = this.getEncryption().encrypt(accessToken);
            }
            if (refreshToken) {
              data.refresh_token = this.getEncryption().encrypt(refreshToken);
            }

            if (dto.primary_color !== undefined)
              data.primary_color = dto.primary_color;
            if (dto.secondary_color !== undefined)
              data.secondary_color = dto.secondary_color;

            if (dto.facebook_url !== undefined)
              data.facebook_url = dto.facebook_url;
            if (dto.instagram_url !== undefined)
              data.instagram_url = dto.instagram_url;
            if (dto.youtube_url !== undefined)
              data.youtube_url = dto.youtube_url;
            if (dto.twitter_url !== undefined)
              data.twitter_url = dto.twitter_url;
            if (dto.tiktok_url !== undefined) data.tiktok_url = dto.tiktok_url;
            if (dto.whatsapp_number !== undefined)
              data.whatsapp_number = dto.whatsapp_number;
            if (dto.operational_hours !== undefined)
              data.operational_hours = dto.operational_hours;

            let sidebarBuildingPathToDelete: string | null = null;
            const currentMeta = this.asMetaRecord(sekolah.meta);
            if (sidebarBuildingImage && removeSidebarBuildingImage) {
              throw new BadRequestException(
                'Pilih salah satu: unggah foto bangunan baru atau hapus foto lama.',
              );
            }

            if (sidebarBuildingImage) {
              const oldSidebarBuildingPath = this.getSidebarBuildingPath(
                currentMeta.sidebar_building_image,
              );
              const { filename } = await this.processAndSaveImage(
                'sidebar_building_image',
                sidebarBuildingImage,
                sekolah_id,
              );
              newlySavedSidebarBuildingPath = `/public/sekolah/${sekolah_id}/sidebar_building_image/${filename}`;
              data.meta = {
                ...currentMeta,
                sidebar_building_image: newlySavedSidebarBuildingPath,
              };
              sidebarBuildingPathToDelete = oldSidebarBuildingPath;
            } else if (removeSidebarBuildingImage) {
              sidebarBuildingPathToDelete = this.getSidebarBuildingPath(
                currentMeta.sidebar_building_image,
              );
              data.meta = {
                ...currentMeta,
                sidebar_building_image: null,
              };
            }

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

            const updated = await tx.sekolah.update({
              where: { id: sekolah_id },
              data,
            });

            return {
              updated,
              sidebarBuildingPathToDelete,
            };
          },
        );
      } catch (error) {
        if (newlySavedSidebarBuildingPath) {
          await this.deleteOwnedSidebarBuildingFile(
            sekolah_id,
            newlySavedSidebarBuildingPath,
          );
        }
        throw error;
      }

      if (transactionResult.sidebarBuildingPathToDelete) {
        await this.deleteOwnedSidebarBuildingFile(
          sekolah_id,
          transactionResult.sidebarBuildingPathToDelete,
        );
      }

      return this.toResponse(transactionResult.updated);
    } catch (error) {
      this.logger.error('Gagal memperbarui data sekolah');
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Gagal memperbarui data sekolah');
    }
  }

  private asMetaRecord(meta: unknown): Record<string, any> {
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return {};
    return { ...(meta as Record<string, any>) };
  }

  private getSidebarBuildingPath(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }

  private resolveOwnedSidebarBuildingFile(
    sekolah_id: number,
    fileUrl: string | null,
  ): string | null {
    if (!fileUrl) return null;
    const normalized = fileUrl.replace(/\\/g, '/');
    const prefix = `/public/sekolah/${sekolah_id}/sidebar_building_image/`;
    if (!normalized.startsWith(prefix)) return null;

    const filename = normalized.slice(prefix.length);
    if (!filename || filename.includes('/') || filename === '..') return null;

    const directory = path.resolve(
      this.uploadBasePath,
      sekolah_id.toString(),
      'sidebar_building_image',
    );
    const filePath = path.resolve(directory, filename);
    return path.dirname(filePath) === directory ? filePath : null;
  }

  private async deleteOwnedSidebarBuildingFile(
    sekolah_id: number,
    fileUrl: string | null,
  ): Promise<void> {
    const filePath = this.resolveOwnedSidebarBuildingFile(sekolah_id, fileUrl);
    if (!filePath) return;

    try {
      await fs.promises.unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn(
          `Gagal menghapus file foto bangunan sekolah ${sekolah_id}`,
        );
      }
    }
  }

  async updateMeta(
    sekolah_id: number,
    metaPayload: Record<string, any>,
  ): Promise<any> {
    try {
      if (
        Object.prototype.hasOwnProperty.call(
          metaPayload,
          'sidebar_building_image',
        )
      ) {
        throw new BadRequestException(
          'Foto bangunan sekolah harus diubah melalui unggahan Pengaturan Umum.',
        );
      }
      const updated = await this.withSettingsMutationLock(
        sekolah_id,
        async (tx) => {
          const sekolah = await tx.sekolah.findUnique({
            where: { id: sekolah_id },
          });

          if (!sekolah) {
            throw new NotFoundException(
              `Sekolah dengan ID ${sekolah_id} tidak ditemukan`,
            );
          }

          const currentMeta = this.asMetaRecord(sekolah.meta);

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

          return tx.sekolah.update({
            where: { id: sekolah_id },
            data: {
              meta: updatedMeta,
              ...(description !== undefined && { description }),
            },
          });
        },
      );

      return this.toResponse(updated);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Gagal memperbarui meta sekolah');
    }
  }

  async uploadHero(
    sekolah_id: number,
    file: Express.Multer.File,
  ): Promise<{ url: string }> {
    try {
      return await this.withSettingsMutationLock(sekolah_id, async (tx) => {
        const sekolah = await tx.sekolah.findUnique({
          where: { id: sekolah_id },
        });

        if (!sekolah) {
          throw new NotFoundException('Sekolah tidak ditemukan');
        }

        const currentMeta = this.asMetaRecord(sekolah.meta);
        const currentHero = currentMeta.hero || {};

        const { filename } = await this.processAndSaveImage(
          'hero_image',
          file,
          sekolah_id,
        );
        const fileUrl = `/public/sekolah/${sekolah_id}/hero_image/${filename}`;

        await tx.sekolah.update({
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
      });
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal upload gambar hero');
    }
  }
}
