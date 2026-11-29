import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcrypt';
import fs from 'fs';
import moment from 'moment';
import 'moment/locale/id';
import { lockWritableSchool } from 'src/common/service/school-tenant-policy';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePegawaiDto } from './dto/create-pegawai.dto';
import { UpdatePegawaiDto } from './dto/update-pegawai.dto';
import { JabatanSekolahEntity, PegawaiEntity } from './entities/pegawai.entity';
import {
  buildPegawaiPhotoUrl,
  managedPegawaiPhotoPath,
  newPegawaiPhotoFilename,
  pegawaiPhotoDirectory,
  pegawaiPhotoDiskPath,
  toPegawaiPhotoUrl,
} from './pegawai-photo';

moment.locale('id');

@Injectable()
export class PegawaiService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PegawaiWhereInput = {
        sekolah_id,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' as const } },
                {
                  username: { contains: search, mode: 'insensitive' as const },
                },
                { nip: { contains: search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };

      const [pegawais, total] = await Promise.all([
        this.prisma.pegawai.findMany({
          where,
          include: {
            jabatanSekolah: true,
          },
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.pegawai.count({ where }),
      ]);

      return {
        data: {
          list: pegawais.map((pegawai) => ({
            id: pegawai.id,
            uuid: pegawai.uuid,
            name: pegawai.name,
            username: pegawai.username,
            nip: pegawai.nip,
            photo: toPegawaiPhotoUrl(sekolah_id, pegawai.photo),
            gender: pegawai.gender,
            status_pegawai: pegawai.status_pegawai,
            status_aktif: pegawai.status_aktif,
            jabatan: plainToInstance(
              JabatanSekolahEntity,
              pegawai.jabatanSekolah,
            ),
            updated_at: pegawai.updated_at
              ? moment(pegawai.updated_at).format('DD MMMM YYYY HH:mm')
              : null,
          })),
          total,
        },
      };
    } catch {
      throw new InternalServerErrorException('Gagal mengambil data pegawai');
    }
  }

  async findOne(id: number, sekolah_id: number): Promise<PegawaiEntity> {
    try {
      const pegawai = await this.prisma.pegawai.findFirst({
        where: { id, sekolah_id },
      });

      if (!pegawai) {
        throw new NotFoundException(`Pegawai dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(PegawaiEntity, pegawai);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail pegawai');
    }
  }

  async create(
    sekolah_id: number,
    createPegawaiDto: CreatePegawaiDto,
    photoFile?: Express.Multer.File,
  ): Promise<PegawaiEntity> {
    let newPhoto: string | null = null;
    let committed = false;
    try {
      if (createPegawaiDto.remove_photo) {
        throw new BadRequestException(
          'Hapus foto hanya tersedia saat mengedit pegawai.',
        );
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(createPegawaiDto.password, salt);

      const pegawai = await this.prisma.$transaction(
        async (tx) => {
          await lockWritableSchool(tx, sekolah_id);
          await this.assertJabatanInSchool(
            tx,
            sekolah_id,
            createPegawaiDto.jabatan_id,
          );

          const existing = await tx.pegawai.findFirst({
            where: { username: createPegawaiDto.username },
            select: { id: true },
          });
          if (existing) {
            throw new ConflictException('Username sudah digunakan');
          }

          if (photoFile) {
            newPhoto = await this.writePhoto(sekolah_id, photoFile);
          }

          return tx.pegawai.create({
            data: {
              sekolah_id,
              name: createPegawaiDto.name,
              nip: this.normalizeNullableText(createPegawaiDto.nip),
              photo: newPhoto,
              jabatan_id: createPegawaiDto.jabatan_id,
              gender: createPegawaiDto.gender,
              status_pegawai: createPegawaiDto.status_pegawai,
              status_aktif: createPegawaiDto.status_aktif,
              username: createPegawaiDto.username,
              password: hashedPassword,
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      committed = true;

      return plainToInstance(PegawaiEntity, pegawai);
    } catch (error) {
      if (!committed && newPhoto) {
        await this.cleanupManagedPhoto(sekolah_id, newPhoto);
      }
      if (error instanceof HttpException) throw error;
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Username sudah digunakan');
      }
      if (this.isForeignKeyConstraintError(error)) {
        throw new ConflictException(
          'Jabatan pegawai tidak lagi sesuai dengan sekolah. Muat ulang data.',
        );
      }
      throw new InternalServerErrorException('Gagal membuat data pegawai');
    }
  }

  async update(
    pegawai: PegawaiEntity,
    updatePegawaiDto: UpdatePegawaiDto,
    photoFile?: Express.Multer.File,
    sekolah_id: number = pegawai.sekolah_id,
  ): Promise<PegawaiEntity> {
    const sekolahId = sekolah_id;
    const previousPhoto = pegawai.photo ?? null;
    let newPhoto: string | null = null;
    let committed = false;

    try {
      if (photoFile && updatePegawaiDto.remove_photo) {
        throw new BadRequestException(
          'Pilih salah satu: ganti foto atau hapus foto.',
        );
      }

      const {
        password,
        username,
        remove_photo: removePhoto,
        ...rest
      } = updatePegawaiDto;
      const data: Prisma.PegawaiUpdateManyMutationInput = { ...rest };

      if (rest.nip !== undefined) {
        data.nip = this.normalizeNullableText(rest.nip);
      }
      if (password) {
        const salt = await bcrypt.genSalt(10);
        data.password = await bcrypt.hash(password, salt);
      }

      const photoChanged = Boolean(photoFile) || removePhoto === true;
      if (removePhoto) {
        data.photo = null;
      }

      const updated = await this.prisma.$transaction(
        async (tx) => {
          await lockWritableSchool(tx, sekolahId);
          if (updatePegawaiDto.jabatan_id !== undefined) {
            await this.assertJabatanInSchool(
              tx,
              sekolahId,
              updatePegawaiDto.jabatan_id,
            );
          }

          if (username && username !== pegawai.username) {
            const existing = await tx.pegawai.findFirst({
              where: {
                username,
                id: { not: pegawai.id },
              },
              select: { id: true },
            });
            if (existing) {
              throw new ConflictException(
                `Username '${username}' sudah digunakan`,
              );
            }
            data.username = username;
          }

          if (photoFile) {
            newPhoto = await this.writePhoto(sekolahId, photoFile);
            data.photo = newPhoto;
          }

          const result = await tx.pegawai.updateMany({
            where: {
              id: pegawai.id,
              sekolah_id: sekolahId,
              ...(photoChanged ? { photo: previousPhoto } : {}),
            },
            data,
          });
          if (result.count !== 1) {
            throw new ConflictException(
              photoChanged
                ? 'Foto pegawai telah berubah. Muat ulang data sebelum mencoba lagi.'
                : 'Data pegawai telah berubah. Muat ulang data sebelum mencoba lagi.',
            );
          }
          return tx.pegawai.findUnique({
            where: { id: pegawai.id },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      committed = true;

      if (!updated) {
        throw new InternalServerErrorException(
          'Data pegawai tidak ditemukan setelah diperbarui',
        );
      }
      if (photoChanged && previousPhoto && previousPhoto !== updated.photo) {
        await this.cleanupManagedPhoto(sekolahId, previousPhoto);
      }

      return this.toResponse(updated, sekolahId);
    } catch (error) {
      if (!committed && newPhoto) {
        await this.cleanupManagedPhoto(sekolahId, newPhoto);
      }
      if (error instanceof HttpException) throw error;
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Username sudah digunakan');
      }
      if (this.isForeignKeyConstraintError(error)) {
        throw new ConflictException(
          'Jabatan pegawai tidak lagi sesuai dengan sekolah. Muat ulang data.',
        );
      }
      throw new InternalServerErrorException('Gagal memperbarui data pegawai');
    }
  }

  async remove(
    pegawai: PegawaiEntity,
    sekolah_id: number = pegawai.sekolah_id,
  ): Promise<void> {
    try {
      await this.prisma.pegawai.delete({
        where: { id: pegawai.id },
      });
      if (pegawai.photo && sekolah_id) {
        await this.cleanupManagedPhoto(sekolah_id, pegawai.photo);
      }
    } catch {
      throw new InternalServerErrorException('Gagal menghapus data pegawai');
    }
  }

  async getOptions(sekolah_id: number) {
    try {
      const options = await this.prisma.pegawai.findMany({
        where: { sekolah_id, status_aktif: 'aktif' },
        select: { id: true, name: true, photo: true },
        orderBy: { name: 'asc' },
      });
      return options.map((item) => ({
        ...item,
        photo: toPegawaiPhotoUrl(sekolah_id, item.photo),
      }));
    } catch {
      throw new InternalServerErrorException('Gagal mengambil opsi pegawai');
    }
  }

  toResponse(
    pegawai: PegawaiEntity,
    sekolah_id: number = pegawai.sekolah_id,
  ): PegawaiEntity {
    return plainToInstance(PegawaiEntity, {
      ...pegawai,
      photo: toPegawaiPhotoUrl(sekolah_id, pegawai.photo),
    });
  }

  async assertJabatanInSchool(
    prisma: Pick<Prisma.TransactionClient, 'jabatanSekolah'>,
    sekolahId: number,
    jabatanId: number,
  ): Promise<void> {
    if (!Number.isInteger(jabatanId) || jabatanId <= 0) {
      throw new BadRequestException('Jabatan pegawai tidak valid.');
    }
    const jabatan = await prisma.jabatanSekolah.findFirst({
      where: { id: jabatanId, sekolah_id: sekolahId },
      select: { id: true },
    });
    if (!jabatan) {
      throw new BadRequestException(
        'Jabatan tidak ditemukan pada sekolah ini.',
      );
    }
  }

  private normalizeNullableText(value?: string | null): string | null {
    const normalized = value?.trim();
    return normalized ? normalized : null;
  }

  private async writePhoto(
    sekolahId: number,
    file: Express.Multer.File,
  ): Promise<string> {
    const directory = pegawaiPhotoDirectory(sekolahId);
    await fs.promises.mkdir(directory, { recursive: true });

    const filename = newPegawaiPhotoFilename();
    const destination = pegawaiPhotoDiskPath(sekolahId, filename);
    await fs.promises.writeFile(destination, file.buffer, { flag: 'wx' });
    return buildPegawaiPhotoUrl(sekolahId, filename);
  }

  private async cleanupManagedPhoto(
    sekolahId: number,
    storedPhoto: string,
  ): Promise<void> {
    const target = managedPegawaiPhotoPath(sekolahId, storedPhoto);
    if (!target) return;
    try {
      await fs.promises.unlink(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error(
          `Gagal membersihkan foto pegawai terkelola: ${target}`,
          error,
        );
      }
    }
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  private isForeignKeyConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    );
  }
}
