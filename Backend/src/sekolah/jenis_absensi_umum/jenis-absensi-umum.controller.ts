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
import { CreateJenisAbsensiUmumDto } from './dto/create-jenis-absensi-umum.dto';
import { FindJenisAbsensiUmumQueryDto } from './dto/find-jenis-absensi-umum-query.dto';
import { UpdateJenisAbsensiUmumDto } from './dto/update-jenis-absensi-umum.dto';
import { JenisAbsensiUmumEntity } from './entities/jenis-absensi-umum.entity';
import { JenisAbsensiUmumService } from './jenis-absensi-umum.service';
import { ParsePositiveIdPipe } from './pipes/parse-positive-id.pipe';

@Controller('sekolah/:uuid/jenis-absensi-umum')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard, SekolahAdminGuard)
export class JenisAbsensiUmumController {
  constructor(
    private readonly jenisAbsensiUmumService: JenisAbsensiUmumService,
  ) {}

  @Get()
  findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindJenisAbsensiUmumQueryDto,
  ) {
    return this.jenisAbsensiUmumService.findAll(sekolah_id, query);
  }

  @Get(':id')
  async findOne(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParsePositiveIdPipe) id: number,
  ): Promise<{ data: JenisAbsensiUmumEntity }> {
    const item = await this.jenisAbsensiUmumService.findOne(sekolah_id, id);
    return { data: item };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() dto: CreateJenisAbsensiUmumDto,
  ): Promise<{ data: JenisAbsensiUmumEntity }> {
    const item = await this.jenisAbsensiUmumService.create(sekolah_id, dto);
    return { data: item };
  }

  @Put(':id')
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParsePositiveIdPipe) id: number,
    @Body() dto: UpdateJenisAbsensiUmumDto,
  ): Promise<{ data: JenisAbsensiUmumEntity }> {
    const item = await this.jenisAbsensiUmumService.update(sekolah_id, id, dto);
    return { data: item };
  }

  @Delete(':id')
  remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParsePositiveIdPipe) id: number,
  ) {
    return this.jenisAbsensiUmumService.remove(sekolah_id, id);
  }
}
