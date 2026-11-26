import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JWTPegawaiAuthGuard } from '../common/guards/jwt-pegawai-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { PresensiPegawaiService } from './presensi_pegawai.service';
import { SekolahTenantGuard } from '../common/guards/jwt-auth.guard';
import { EmployeeWebOriginGuard } from '../common/guards/employee-web-origin.guard';
import { EmployeeAttendanceService } from './employee-attendance.service';
import { RecordEmployeeAttendanceDto } from './dto/record-employee-attendance.dto';
import { EmployeeAttendanceHistoryQueryDto } from './dto/employee-attendance-history-query.dto';
import { EmployeeAttendanceIdentity } from './attendance-support';

@Controller('pegawai/:uuid')
@UseGuards(JWTPegawaiAuthGuard, SekolahTenantGuard)
export class PresensiPegawaiController {
  constructor(
    private readonly service: PresensiPegawaiService,
    private readonly attendance: EmployeeAttendanceService,
  ) {}

  @Get('absensi/hari-ini')
  async getToday(
    @CurrentSekolah() user: {
      id: number;
      sekolah_id: number;
      uuid: string;
    },
  ) {
    return {
      data: await this.attendance.getToday(this.identity(user)),
    };
  }

  @Post('absensi/masuk')
  @HttpCode(HttpStatus.OK)
  @UseGuards(EmployeeWebOriginGuard)
  async checkIn(
    @CurrentSekolah() user: {
      id: number;
      sekolah_id: number;
      uuid: string;
    },
    @Body() location: RecordEmployeeAttendanceDto,
  ) {
    return {
      data: await this.attendance.checkIn(this.identity(user), location),
    };
  }

  @Post('absensi/pulang')
  @HttpCode(HttpStatus.OK)
  @UseGuards(EmployeeWebOriginGuard)
  async checkOut(
    @CurrentSekolah() user: {
      id: number;
      sekolah_id: number;
      uuid: string;
    },
    @Body() location: RecordEmployeeAttendanceDto,
  ) {
    return {
      data: await this.attendance.checkOut(this.identity(user), location),
    };
  }

  @Get('absensi/riwayat')
  async getHistory(
    @CurrentSekolah() user: {
      id: number;
      sekolah_id: number;
      uuid: string;
    },
    @Query() query: EmployeeAttendanceHistoryQueryDto,
  ) {
    return {
      data: await this.attendance.getHistory(this.identity(user), query),
    };
  }

  @Get('list_presensi')
  async getPresensi(
    @CurrentSekolah('id') pegawaiId: number,
    @CurrentSekolah('sekolah_id') sekolahId: number,
  ) {
    const data = await this.service.getPresensiHistory(pegawaiId, sekolahId);
    return {
      message: 'Success',
      data,
    };
  }

  @Get('waktu-sekolah')
  async getSchoolClock(@CurrentSekolah('sekolah_id') sekolahId: number) {
    return {
      data: await this.service.getSchoolClock(Number(sekolahId)),
    };
  }

  private identity(user: {
    id: number;
    sekolah_id: number;
    uuid: string;
  }): EmployeeAttendanceIdentity {
    return {
      pegawai_id: Number(user.id),
      sekolah_id: Number(user.sekolah_id),
      sekolah_uuid: user.uuid,
    };
  }
}
