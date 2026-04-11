import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Injectable, NotFoundException } from '@nestjs/common';
// import { PrismaService } from 'src/prisma/prisma.service';
import { PermitService } from '../permit.service';
// import { PrismaService } from 'src/prisma/prisma.service';

@ValidatorConstraint({ async: true })
@Injectable()
export class IsPegawaiExist implements ValidatorConstraintInterface {
  constructor(
    // private prisma: PrismaService,
    private permitService: PermitService,
  ) {}

  async validate(pegawai_id: number, args: ValidationArguments) {
    if (!pegawai_id) return false;

    const pegawai = await this.permitService.findPegawaiNotPermit(pegawai_id);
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
