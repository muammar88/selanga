import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  Header,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
  SekolahAdminGuard,
} from '../common/guards/jwt-auth.guard';
import {
  HistoryPegawaiAbsensiTodayEntity,
  Ringkasan,
} from './entities/ringkasan.entity';
import { RingkasanService } from './ringkasan.service';
import { EmployeeAttendanceReportService } from '../laporan_presensi/employee-attendance-report.service';
import { EmployeeAttendanceReportQueryDto } from '../laporan_presensi/dto/employee-attendance-report.dto';

@Controller('sekolah/:uuid/ringkasan')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class RingkasanController {
  constructor(
    private readonly ringkasanService: RingkasanService,
    private readonly employeeReports: EmployeeAttendanceReportService,
  ) {}

  @Get('absensi-pegawai/pegawai')
  @UseGuards(SekolahAdminGuard)
  @Header('Cache-Control', 'private, no-store')
  async employeeReportOptions(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @CurrentSekolah('uuid') sekolah_uuid: string,
  ) {
    return {
      data: await this.employeeReports.getEmployeeAttendanceOptions({
        sekolah_id,
        sekolah_uuid,
      }),
    };
  }

  @Get('absensi-pegawai')
  @UseGuards(SekolahAdminGuard)
  @Header('Cache-Control', 'private, no-store')
  async employeeReport(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @CurrentSekolah('uuid') sekolah_uuid: string,
    @Query() query: EmployeeAttendanceReportQueryDto,
  ) {
    return {
      data: await this.employeeReports.getEmployeeAttendanceReport(
        { sekolah_id, sekolah_uuid },
        query,
      ),
    };
  }

  @Get('riwayat-presensi-today')
  async findHistoryPegawaiAbsensiToday(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{
    data: { list: HistoryPegawaiAbsensiTodayEntity[]; total: number };
  }> {
    return this.ringkasanService.findAllHistoryPegawaiAbsensiToday(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('stats')
  async getStats(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ): Promise<{ data: Ringkasan }> {
    return this.ringkasanService.getSummaryStats(sekolah_id);
  }
}
