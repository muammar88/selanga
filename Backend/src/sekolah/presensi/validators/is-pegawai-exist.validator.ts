import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
// import { PrismaService } from 'src/prisma/prisma.service';
import { PresensiService } from '../presensi.service';
// import { PrismaService } from 'src/prisma/prisma.service';

@ValidatorConstraint({ async: true })
@Injectable()
export class IsPegawaiExist implements ValidatorConstraintInterface {
  constructor(
    @Inject(REQUEST) private request: any,
    private presensiService: PresensiService,
  ) {}

  async validate(pegawai_id: number, args: ValidationArguments) {
    const sekolah_id = this.request.user?.id;

    if (!pegawai_id) return false;

    const pegawai = await this.presensiService.findOnePegawai(
      Number(sekolah_id),
      Number(pegawai_id),
    );
    if (!pegawai) {
      throw new NotFoundException(
        `Pegawai dengan ID ${pegawai_id} tidak ditemukan`,
      );
    }

    console.log('pegawai result:', pegawai);

    return !!pegawai;
  }

  defaultMessage(args: ValidationArguments) {
    return 'Pegawai tidak ditemukan';
  }
}
