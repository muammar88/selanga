import { Controller, Get, Post, Body, Param, Delete, Query, UseGuards, ParseIntPipe, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { AbsensiSiswaService } from './absensi_siswa.service';
import { CreateAbsensiSiswaDto } from './dto/create-absensi_siswa.dto';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { FindAbsensiSiswaPipe } from './pipes/absensi_siswa-find.pipe';
import { AbsensiSiswaEntity } from './entities/absensi_siswa.entity';

@Controller('sekolah/:uuid/absensi-siswa')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class AbsensiSiswaController {
  constructor(private readonly absensiSiswaService: AbsensiSiswaService) {}

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.absensiSiswaService.findAll(uuid, search, page, limit);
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
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.absensiSiswaService.remove(id);
  }
}
