import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Gender } from '@prisma/client';
import { UpdateMobileProfileDto } from '../dto/update-mobile-profile.dto';

const allowedFields = new Set(['name', 'gender']);
const genderValues = new Set<string>(Object.values(Gender));

@Injectable()
export class UpdateMobileProfilePipe implements PipeTransform<
  unknown,
  UpdateMobileProfileDto
> {
  transform(value: unknown): UpdateMobileProfileDto {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new BadRequestException('Body profil harus berupa objek JSON.');
    }

    const body = value as Record<string, unknown>;
    const fields = Object.keys(body);
    if (fields.length === 0) {
      throw new BadRequestException(
        'Kirim minimal satu field profil yang dapat diperbarui.',
      );
    }

    const forbiddenFields = fields.filter((field) => !allowedFields.has(field));
    if (forbiddenFields.length > 0) {
      throw new BadRequestException(
        `Field tidak diizinkan: ${forbiddenFields.join(', ')}.`,
      );
    }

    const dto = new UpdateMobileProfileDto();

    if (Object.prototype.hasOwnProperty.call(body, 'name')) {
      if (body.name === null || typeof body.name !== 'string') {
        throw new BadRequestException('Nama lengkap harus berupa teks.');
      }
      const name = body.name.trim();
      if (name.length === 0) {
        throw new BadRequestException('Nama lengkap wajib diisi.');
      }
      if (name.length > 150) {
        throw new BadRequestException('Nama lengkap maksimal 150 karakter.');
      }
      dto.name = name;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'gender')) {
      if (
        body.gender === null ||
        typeof body.gender !== 'string' ||
        !genderValues.has(body.gender)
      ) {
        throw new BadRequestException('Jenis kelamin tidak valid.');
      }
      dto.gender = body.gender as Gender;
    }

    if (dto.name === undefined && dto.gender === undefined) {
      throw new BadRequestException(
        'Kirim minimal satu field profil yang dapat diperbarui.',
      );
    }

    return dto;
  }
}
