import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { CreateJadwalAbsensiUmumDto } from './dto/create-jadwal-absensi-umum.dto';
import { FindJadwalAbsensiUmumQueryDto } from './dto/find-jadwal-absensi-umum-query.dto';
import { UpdateJadwalAbsensiUmumDto } from './dto/update-jadwal-absensi-umum.dto';
import { JadwalAbsensiUmumEntity } from './entities/jadwal-absensi-umum.entity';
import { JadwalAbsensiUmumService } from './jadwal-absensi-umum.service';
import { ParseJadwalIdPipe } from './pipes/parse-jadwal-id.pipe';

@Controller('sekolah/:uuid/jadwal-absensi-umum')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard, SekolahAdminGuard)
export class JadwalAbsensiUmumController {
  constructor(
    private readonly jadwalAbsensiUmumService: JadwalAbsensiUmumService,
  ) {}

  @Get()
  findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindJadwalAbsensiUmumQueryDto,
  ) {
    return this.jadwalAbsensiUmumService.findAll(sekolah_id, query);
  }

  @Get(':id')
  async findOne(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseJadwalIdPipe) id: number,
  ): Promise<{ data: JadwalAbsensiUmumEntity }> {
    const item = await this.jadwalAbsensiUmumService.findOne(sekolah_id, id);
    return { data: item };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() dto: CreateJadwalAbsensiUmumDto,
  ): Promise<{ data: JadwalAbsensiUmumEntity }> {
    const item = await this.jadwalAbsensiUmumService.create(sekolah_id, dto);
    return { data: item };
  }

  @Put(':id')
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseJadwalIdPipe) id: number,
    @Body() dto: UpdateJadwalAbsensiUmumDto,
  ): Promise<{ data: JadwalAbsensiUmumEntity }> {
    const item = await this.jadwalAbsensiUmumService.update(
      sekolah_id,
      id,
      dto,
    );
    return { data: item };
  }

  @Delete(':id')
  remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseJadwalIdPipe) id: number,
  ) {
    return this.jadwalAbsensiUmumService.remove(sekolah_id, id);
  }
}
