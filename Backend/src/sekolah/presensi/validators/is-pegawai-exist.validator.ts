import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Injectable } from '@nestjs/common';
import { PresensiService } from '../presensi.service';

@ValidatorConstraint({ async: true })
@Injectable()
export class IsPegawaiExist implements ValidatorConstraintInterface {
  constructor(private presensiService: PresensiService) {}

  async validate(pegawai_id: number, args: ValidationArguments) {
    try {
      if (!pegawai_id) return false;

      const dto = args.object as any;
      const date_presensi = dto.date_presensi;

      // ✅ cek pegawai
      const pegawai = await this.presensiService.findOnePegawai(
        Number(pegawai_id),
      );

      if (!pegawai) {
        dto.__errorType = 'NOT_FOUND'; // 🔥 simpan di DTO
        return false;
      }

      // ✅ cek duplikat
      const isExist = await this.presensiService.isAlreadyPresensi(
        Number(pegawai_id),
        date_presensi,
      );

      if (isExist) {
        dto.__errorType = 'ALREADY_EXIST'; // 🔥 simpan di DTO
        return false;
      }

      return true;
    } catch (error) {
      console.error('Validator error:', error);
      return false;
    }
  }

  defaultMessage(args: ValidationArguments): string {
    const dto = args.object as any;

    if (dto.__errorType === 'NOT_FOUND') {
      return `Pegawai dengan ID ${args.value} tidak ditemukan`;
    }

    if (dto.__errorType === 'ALREADY_EXIST') {
      return `Pegawai sudah melakukan presensi pada tanggal ${dto.date_presensi}`;
    }

    return 'Validasi pegawai gagal';
  }
}
