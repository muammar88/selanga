import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { LaporanPresensiService } from './laporan_presensi.service';
import { FilterLaporanPresensiDto } from './dto/filter-laporan-presensi.dto';
import { FindSekolahPipe } from '../pipes/sekolah-find.pipe';
import { Sekolah } from '@prisma/client';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';

@Controller('sekolah/:uuid/laporan-presensi')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
export class LaporanPresensiController {
  constructor(
    private readonly laporanPresensiService: LaporanPresensiService,
  ) {}

  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async getReport(
    @Param('uuid', FindSekolahPipe) sekolah: Sekolah,
    @Query() filters: FilterLaporanPresensiDto,
  ) {
    return this.laporanPresensiService.getReport(sekolah.id, filters);
  }

  @Get('pegawai')
  async getEmployees(@Param('uuid', FindSekolahPipe) sekolah: Sekolah) {
    return this.laporanPresensiService.getEmployees(sekolah.id);
  }
}
