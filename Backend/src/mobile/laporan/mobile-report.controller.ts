import {
  Controller,
  Get,
  Header,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentMobileUser } from '../common/decorators/current-mobile-user.decorator';
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  MobileReportDetailsQueryDto,
  MobileEmployeeAttendanceReportQueryDto,
  MobileReportSummaryQueryDto,
} from './dto/mobile-report-query.dto';
import { MobileReportService } from './mobile-report.service';

type MobileUser = {
  id: number;
  sekolah_id: number;
  sekolah_uuid: string;
};

@ApiTags('Mobile Laporan')
@ApiBearerAuth()
@ApiParam({ name: 'uuid', description: 'UUID sekolah pada sesi mobile' })
@Controller('mobile/:uuid/laporan')
@UseGuards(JwtMobileAuthGuard)
export class MobileReportController {
  constructor(private readonly reportService: MobileReportService) {}

  @Get('ringkasan')
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @ApiOperation({
    summary: 'Ringkasan laporan sekolah untuk kepala sekolah aktif',
  })
  @ApiOkResponse({
    description:
      'Statistik sekolah hari ini. Sumber absensi umum tanpa transaksi ditandai tidak tersedia; detail siswa memakai jadwal mata pelajaran.',
  })
  async getSummary(
    @CurrentMobileUser() user: MobileUser,
    @Query() query: MobileReportSummaryQueryDto,
  ) {
    return {
      data: await this.reportService.getSummary(this.identity(user), query),
    };
  }

  @Get('absensi-pegawai/pegawai')
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @ApiOperation({
    summary: 'Pilihan pegawai aktif untuk filter laporan absensi',
  })
  async getEmployeeAttendanceOptions(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.reportService.getEmployeeAttendanceOptions(
        this.identity(user),
      ),
    };
  }

  @Get('absensi-pegawai')
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @ApiOperation({
    summary: 'Rekap atau riwayat absensi pegawai berdasarkan rentang tanggal',
  })
  async getEmployeeAttendanceReport(
    @CurrentMobileUser() user: MobileUser,
    @Query() query: MobileEmployeeAttendanceReportQueryDto,
  ) {
    return {
      data: await this.reportService.getEmployeeAttendanceReport(
        this.identity(user),
        query,
      ),
    };
  }

  @Get('rincian')
  @Header('Cache-Control', 'private, no-store, max-age=0')
  @ApiOperation({
    summary: 'Rincian paginasi status siswa atau pegawai pada laporan',
  })
  async getDetails(
    @CurrentMobileUser() user: MobileUser,
    @Query() query: MobileReportDetailsQueryDto,
  ) {
    return {
      data: await this.reportService.getDetails(this.identity(user), query),
    };
  }

  private identity(user: MobileUser) {
    if (!user) throw new UnauthorizedException('Sesi mobile tidak valid');
    return {
      pegawai_id: user.id,
      sekolah_id: user.sekolah_id,
      sekolah_uuid: user.sekolah_uuid,
    };
  }
}
