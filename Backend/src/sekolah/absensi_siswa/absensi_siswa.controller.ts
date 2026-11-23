import { Controller, Get, Post, Body, Param, Delete, Query, UseGuards, ParseIntPipe, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { AbsensiSiswaService } from './absensi_siswa.service';
import { CreateAbsensiSiswaDto } from './dto/create-absensi_siswa.dto';
import { AbsensiSiswaHistoryQueryDto } from './dto/absensi-siswa-history-query.dto';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { FindAbsensiSiswaPipe } from './pipes/absensi_siswa-find.pipe';
import { AbsensiSiswaEntity } from './entities/absensi_siswa.entity';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';

@Controller('sekolah/:uuid/absensi-siswa')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class AbsensiSiswaController {
  constructor(private readonly absensiSiswaService: AbsensiSiswaService) {}

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query() query: AbsensiSiswaHistoryQueryDto,
  ) {
    return this.absensiSiswaService.findAll(uuid, query);
  }

  @Get('riwayat-umum')
  findGeneralHistory(
    @Param('uuid') uuid: string,
    @Query() query: AbsensiSiswaHistoryQueryDto,
  ) {
    return this.absensiSiswaService.findAll(uuid, {
      ...query,
      category: 'umum',
    });
  }

  @Get('detail/:id')
  async findOne(@Param('id', FindAbsensiSiswaPipe) absensiSiswa: AbsensiSiswaEntity) {
    return { data: absensiSiswa };
  }

  @Post()
  create(
    @Param('uuid') uuid: string,
    @Body() createDto: CreateAbsensiSiswaDto,
  ) {
    return this.absensiSiswaService.create(uuid, createDto);
  }

  @Delete(':id')
  remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.absensiSiswaService.remove(id, sekolah_id);
  }
}
