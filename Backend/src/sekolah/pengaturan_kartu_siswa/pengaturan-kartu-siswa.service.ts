import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdatePengaturanKartuSiswaDto } from './dto/update.dto';
import {
  createDefaultKartuSiswaLayout,
  parseKartuSiswaLayout,
} from './kartu-siswa-layout';

type AssetKey =
  | 'background_depan'
  | 'background_belakang'
  | 'tanda_tangan'
  | 'stempel';

interface AssetFiles {
  background_depan?: Express.Multer.File;
  background_belakang?: Express.Multer.File;
  tanda_tangan?: Express.Multer.File;
  stempel?: Express.Multer.File;
}

interface TemplateRecord {
  layout_config: unknown;
  konten_belakang: string;
  teks_penerbitan: string | null;
  nama_kepala_sekolah: string | null;
  jabatan_kepala_sekolah: string | null;
  background_depan: string | null;
  background_belakang: string | null;
  tanda_tangan: string | null;
  stempel: string | null;
  updated_at: Date;
}

const ASSET_KEYS: AssetKey[] = [
  'background_depan',
  'background_belakang',
  'tanda_tangan',
  'stempel',
];

const DELETE_FLAGS: Record<AssetKey, keyof UpdatePengaturanKartuSiswaDto> = {
  background_depan: 'hapus_background_depan',
  background_belakang: 'hapus_background_belakang',
  tanda_tangan: 'hapus_tanda_tangan',
  stempel: 'hapus_stempel',
};

@Injectable()
export class PengaturanKartuSiswaService {
  private readonly logger = new Logger(PengaturanKartuSiswaService.name);
  private readonly schoolUpdateQueues = new Map<number, Promise<void>>();
  private readonly privateUploadBasePath = path.join(
    process.cwd(),
    'private-uploads',
    'pengaturan-kartu-siswa',
  );

  constructor(private readonly prisma: PrismaService) {}

  private async withSchoolUpdateLock<T>(
    sekolahId: number,
    operation: () => Promise<T>,
  ): Promise<T> {
    const previous =
      this.schoolUpdateQueues.get(sekolahId) ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const queued = previous.catch(() => undefined).then(() => gate);
    this.schoolUpdateQueues.set(sekolahId, queued);

    await previous.catch(() => undefined);
    try {
      return await operation();
    } finally {
      release();
      if (this.schoolUpdateQueues.get(sekolahId) === queued) {
        this.schoolUpdateQueues.delete(sekolahId);
      }
    }
  }

  private getSchoolAssetDirectory(sekolahId: number) {
    return path.join(this.privateUploadBasePath, String(sekolahId));
  }

  private async getSchool(sekolahId: number) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { id: sekolahId },
      select: {
        name: true,
        logo: true,
        alamat: true,
        kabupaten_kota: true,
        primary_color: true,
        secondary_color: true,
      },
    });
    if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan.');
    return sekolah;
  }

  private response(
    template: TemplateRecord | null,
    sekolah: Awaited<ReturnType<PengaturanKartuSiswaService['getSchool']>>,
  ) {
    let layout = createDefaultKartuSiswaLayout();
    if (template?.layout_config) {
      try {
        layout = parseKartuSiswaLayout(JSON.stringify(template.layout_config));
      } catch {
        this.logger.warn(
          'Layout kartu siswa tersimpan tidak valid; memakai bawaan.',
        );
      }
    }

    return {
      has_template: Boolean(template),
      updated_at: template?.updated_at ?? null,
      layout_config: layout,
      konten_belakang: template?.konten_belakang ?? '',
      teks_penerbitan: template?.teks_penerbitan ?? '',
      nama_kepala_sekolah: template?.nama_kepala_sekolah ?? '',
      jabatan_kepala_sekolah:
        template?.jabatan_kepala_sekolah ?? 'Kepala Sekolah',
      assets: {
        background_depan: Boolean(template?.background_depan),
        background_belakang: Boolean(template?.background_belakang),
        tanda_tangan: Boolean(template?.tanda_tangan),
        stempel: Boolean(template?.stempel),
      },
      sekolah: {
        name: sekolah.name,
        logo: sekolah.logo,
        alamat: sekolah.alamat,
        kabupaten_kota: sekolah.kabupaten_kota,
        primary_color: sekolah.primary_color,
        secondary_color: sekolah.secondary_color,
      },
    };
  }

  private async findTemplate(sekolahId: number) {
    return this.prisma.pengaturanKartuSiswa.findUnique({
      where: { sekolah_id: sekolahId },
    });
  }

  async findOne(sekolahId: number) {
    try {
      const [template, sekolah] = await Promise.all([
        this.findTemplate(sekolahId),
        this.getSchool(sekolahId),
      ]);
      return this.response(template, sekolah);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error('Gagal mengambil pengaturan kartu siswa', error);
      throw new InternalServerErrorException(
        'Gagal mengambil pengaturan kartu siswa.',
      );
    }
  }

  private extensionFor(file: Express.Multer.File) {
    if (file.mimetype === 'image/webp') return '.webp';
    if (file.mimetype === 'image/png') return '.png';
    if (file.mimetype === 'image/jpeg') return '.jpg';
    throw new BadRequestException(
      'Format gambar hasil pemrosesan tidak didukung.',
    );
  }

  private async writeAsset(
    sekolahId: number,
    key: AssetKey,
    file: Express.Multer.File,
  ): Promise<string> {
    const directory = this.getSchoolAssetDirectory(sekolahId);
    await fs.promises.mkdir(directory, { recursive: true });
    const filename = `${key}-${randomUUID()}${this.extensionFor(file)}`;
    await fs.promises.writeFile(path.join(directory, filename), file.buffer, {
      flag: 'wx',
    });
    return filename;
  }

  private async removeAssetFile(
    sekolahId: number,
    filename: string | null | undefined,
  ) {
    if (!filename) return;
    const safeName = path.basename(filename);
    const filePath = path.join(
      this.getSchoolAssetDirectory(sekolahId),
      safeName,
    );
    try {
      await fs.promises.unlink(filePath);
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException)?.code !== 'ENOENT') {
        this.logger.warn(`Gagal menghapus aset kartu siswa ${safeName}.`);
      }
    }
  }

  async update(
    sekolahId: number,
    dto: UpdatePengaturanKartuSiswaDto,
    files: AssetFiles,
  ) {
    return this.withSchoolUpdateLock(sekolahId, () =>
      this.updateLocked(sekolahId, dto, files),
    );
  }

  private async updateLocked(
    sekolahId: number,
    dto: UpdatePengaturanKartuSiswaDto,
    files: AssetFiles,
  ) {
    const layout = parseKartuSiswaLayout(dto.layout_config);
    const current = await this.findTemplate(sekolahId);
    const sekolah = await this.getSchool(sekolahId);
    const written: Array<{ key: AssetKey; filename: string }> = [];
    const assetChanges: Partial<Record<AssetKey, string | null>> = {};

    const nextFiles: Record<AssetKey, string | null> = {
      background_depan: current?.background_depan ?? null,
      background_belakang: current?.background_belakang ?? null,
      tanda_tangan: current?.tanda_tangan ?? null,
      stempel: current?.stempel ?? null,
    };

    try {
      for (const key of ASSET_KEYS) {
        const file = files[key];
        if (file) {
          const filename = await this.writeAsset(sekolahId, key, file);
          written.push({ key, filename });
          nextFiles[key] = filename;
          assetChanges[key] = filename;
        } else if (dto[DELETE_FLAGS[key]] === true) {
          nextFiles[key] = null;
          assetChanges[key] = null;
        }
      }

      const data = {
        layout_config: layout as unknown as Prisma.InputJsonValue,
        konten_belakang: dto.konten_belakang.replace(/\r\n?/g, '\n'),
        teks_penerbitan:
          dto.teks_penerbitan?.trim() ?? current?.teks_penerbitan ?? '',
        nama_kepala_sekolah:
          dto.nama_kepala_sekolah ?? current?.nama_kepala_sekolah ?? '',
        jabatan_kepala_sekolah:
          dto.jabatan_kepala_sekolah ??
          current?.jabatan_kepala_sekolah ??
          'Kepala Sekolah',
        ...assetChanges,
      };

      const saved = await this.prisma.pengaturanKartuSiswa.upsert({
        where: { sekolah_id: sekolahId },
        create: { sekolah_id: sekolahId, ...data },
        update: data,
      });

      await Promise.all(
        ASSET_KEYS.map(async (key) => {
          if (
            Object.prototype.hasOwnProperty.call(assetChanges, key) &&
            current?.[key] &&
            current[key] !== nextFiles[key]
          ) {
            await this.removeAssetFile(sekolahId, current[key]);
          }
        }),
      );

      return this.response(saved, sekolah);
    } catch (error) {
      await Promise.all(
        written.map(({ filename }) =>
          this.removeAssetFile(sekolahId, filename),
        ),
      );
      if (error instanceof BadRequestException) throw error;
      this.logger.error('Gagal menyimpan pengaturan kartu siswa', error);
      throw new InternalServerErrorException(
        'Gagal menyimpan pengaturan kartu siswa.',
      );
    }
  }

  async reset(sekolahId: number) {
    return this.withSchoolUpdateLock(sekolahId, () =>
      this.resetLocked(sekolahId),
    );
  }

  private async resetLocked(sekolahId: number) {
    try {
      const [current, sekolah] = await Promise.all([
        this.findTemplate(sekolahId),
        this.getSchool(sekolahId),
      ]);
      if (!current) return this.response(null, sekolah);

      const saved = await this.prisma.pengaturanKartuSiswa.update({
        where: { sekolah_id: sekolahId },
        data: {
          layout_config:
            createDefaultKartuSiswaLayout() as unknown as Prisma.InputJsonValue,
          konten_belakang: '',
          teks_penerbitan: '',
          nama_kepala_sekolah: '',
          jabatan_kepala_sekolah: 'Kepala Sekolah',
          background_depan: null,
          background_belakang: null,
          tanda_tangan: null,
          stempel: null,
        },
      });

      await Promise.all(
        ASSET_KEYS.map((key) => this.removeAssetFile(sekolahId, current[key])),
      );
      return this.response(saved, sekolah);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error('Gagal mereset pengaturan kartu siswa', error);
      throw new InternalServerErrorException(
        'Gagal mereset pengaturan kartu siswa.',
      );
    }
  }

  async getAsset(sekolahId: number, asset: string) {
    if (!ASSET_KEYS.includes(asset as AssetKey)) {
      throw new NotFoundException('Aset kartu siswa tidak ditemukan.');
    }
    const key = asset as AssetKey;
    const template = await this.findTemplate(sekolahId);
    const filename = template?.[key];
    if (!filename)
      throw new NotFoundException('Aset kartu siswa tidak ditemukan.');

    const safeName = path.basename(filename);
    const filePath = path.join(
      this.getSchoolAssetDirectory(sekolahId),
      safeName,
    );
    try {
      const buffer = await fs.promises.readFile(filePath);
      const extension = path.extname(safeName).toLowerCase();
      const type =
        extension === '.png'
          ? 'image/png'
          : extension === '.jpg' || extension === '.jpeg'
            ? 'image/jpeg'
            : 'image/webp';
      return { buffer, type };
    } catch {
      throw new NotFoundException('Aset kartu siswa tidak ditemukan.');
    }
  }
}
