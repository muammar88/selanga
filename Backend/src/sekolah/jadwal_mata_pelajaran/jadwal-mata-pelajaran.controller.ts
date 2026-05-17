import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal-mata-pelajaran.dto';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';

@Controller('sekolah/:uuid/jadwal-mata-pelajaran')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class JadwalMataPelajaranController {
  constructor(
    private readonly jadwalMataPelajaranService: JadwalMataPelajaranService,
  ) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('pegawai_id') pegawai_id?: string,
  ) {
    return this.jadwalMataPelajaranService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
      pegawai_id ? parseInt(pegawai_id, 10) : undefined,
    );
  }

  @Get(':id')
  async findOne(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id') id: string,
  ) {
    return this.jadwalMataPelajaranService.findOne(+id, sekolah_id);
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createJadwalMataPelajaranDto: CreateJadwalMataPelajaranDto,
  ) {
    return this.jadwalMataPelajaranService.create(
      sekolah_id,
      createJadwalMataPelajaranDto,
    );
  }

  @Put(':id')
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id') id: string,
    @Body() updateJadwalMataPelajaranDto: UpdateJadwalMataPelajaranDto,
  ) {
    return this.jadwalMataPelajaranService.update(
      +id,
      sekolah_id,
      updateJadwalMataPelajaranDto,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id') id: string,
  ) {
    return this.jadwalMataPelajaranService.remove(+id, sekolah_id);
  }
}
