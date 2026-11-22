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
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { AssignJadwalTahunAjaranDto } from './dto/assign-jadwal-tahun-ajaran.dto';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { FindJadwalAbsensiDto } from './dto/find-jadwal-absensi.dto';
import { FindJadwalDaySummaryDto } from './dto/find-jadwal-day-summary.dto';
import { FindJadwalMataPelajaranDto } from './dto/find-jadwal-mata-pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal-mata-pelajaran.dto';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';

type ScheduleSessionUser = {
  id: number;
  role: 'admin' | 'pegawai';
};

@Controller('sekolah/:uuid/jadwal-mata-pelajaran')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class JadwalMataPelajaranController {
  constructor(
    private readonly jadwalMataPelajaranService: JadwalMataPelajaranService,
  ) {}

  @Get()
  async findAll(
    @CurrentSekolah() user: ScheduleSessionUser,
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindJadwalMataPelajaranDto,
  ) {
    return this.jadwalMataPelajaranService.findAll(
      sekolah_id,
      query,
      this.readAccess(user),
    );
  }

  @Get('opsi-absensi')
  async findAttendanceOptions(
    @CurrentSekolah() user: ScheduleSessionUser,
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindJadwalAbsensiDto,
  ) {
    return this.jadwalMataPelajaranService.findAttendanceOptions(
      sekolah_id,
      query,
      this.readAccess(user),
    );
  }

  @Get('rekap-hari')
  @UseGuards(SekolahAdminGuard)
  async findDaySummary(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindJadwalDaySummaryDto,
  ) {
    return this.jadwalMataPelajaranService.findDaySummary(
      sekolah_id,
      query,
    );
  }

  @Get(':id')
  async findOne(
    @CurrentSekolah() user: ScheduleSessionUser,
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id') id: string,
  ) {
    return this.jadwalMataPelajaranService.findOne(
      +id,
      sekolah_id,
      this.readAccess(user),
    );
  }

  @Post()
  @UseGuards(SekolahAdminGuard)
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createJadwalMataPelajaranDto: CreateJadwalMataPelajaranDto,
  ) {
    return this.jadwalMataPelajaranService.create(
      sekolah_id,
      createJadwalMataPelajaranDto,
    );
  }

  @Put(':id/tahun-ajaran')
  @UseGuards(SekolahAdminGuard)
  async assignAcademicYear(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id') id: string,
    @Body() dto: AssignJadwalTahunAjaranDto,
  ) {
    return this.jadwalMataPelajaranService.assignAcademicYear(
      +id,
      sekolah_id,
      dto,
    );
  }

  @Put(':id')
  @UseGuards(SekolahAdminGuard)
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
  @UseGuards(SekolahAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id') id: string,
  ) {
    return this.jadwalMataPelajaranService.remove(+id, sekolah_id);
  }

  private readAccess(user: ScheduleSessionUser) {
    return {
      role: user.role,
      pegawai_id: user.id,
    };
  }
}
