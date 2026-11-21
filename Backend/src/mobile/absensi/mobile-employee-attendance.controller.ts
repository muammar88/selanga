import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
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
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentMobileUser } from '../common/decorators/current-mobile-user.decorator';
import { MobileAttendanceIdentity } from './attendance-support';
import { AttendanceHistoryQueryDto } from './dto/attendance-query.dto';
import { MobileEmployeeAttendanceService } from './mobile-employee-attendance.service';

type MobileUser = {
  id: number;
  sekolah_id: number;
  sekolah_uuid: string;
};

@ApiTags('Mobile Absensi Pegawai')
@ApiBearerAuth()
@ApiParam({ name: 'uuid', description: 'UUID sekolah pada sesi mobile' })
@UseGuards(JwtMobileAuthGuard)
@Controller('mobile/:uuid/absensi-pegawai')
export class MobileEmployeeAttendanceController {
  constructor(
    private readonly attendanceService: MobileEmployeeAttendanceService,
  ) {}

  @ApiOperation({
    summary: 'Status absensi pegawai hari ini menurut waktu server sekolah',
  })
  @ApiOkResponse({
    description:
      'Waktu server, tanggal sekolah, jadwal kerja, catatan, dan capability tindakan.',
  })
  @Get('hari-ini')
  async getToday(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.attendanceService.getToday(this.identity(user)),
    };
  }

  @ApiOperation({
    summary: 'Catat absensi masuk dari identitas sesi mobile',
  })
  @ApiOkResponse({
    description:
      'Mengembalikan status terbaru. Request ulang tidak mengubah waktu masuk pertama.',
  })
  @Post('masuk')
  @HttpCode(HttpStatus.OK)
  async checkIn(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.attendanceService.checkIn(this.identity(user)),
    };
  }

  @ApiOperation({
    summary: 'Catat absensi pulang setelah absensi masuk valid',
  })
  @ApiOkResponse({
    description:
      'Mengembalikan status terbaru. Request ulang tidak mengubah waktu pulang pertama.',
  })
  @Post('pulang')
  @HttpCode(HttpStatus.OK)
  async checkOut(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.attendanceService.checkOut(this.identity(user)),
    };
  }

  @ApiOperation({
    summary: 'Riwayat dan ringkasan absensi pribadi per bulan',
  })
  @Get('riwayat')
  async getHistory(
    @CurrentMobileUser() user: MobileUser,
    @Query() query: AttendanceHistoryQueryDto,
  ) {
    return {
      data: await this.attendanceService.getHistory(this.identity(user), query),
    };
  }

  private identity(user: MobileUser): MobileAttendanceIdentity {
    if (!user) throw new UnauthorizedException('Sesi mobile tidak valid');
    return {
      pegawai_id: user.id,
      sekolah_id: user.sekolah_id,
      sekolah_uuid: user.sekolah_uuid,
    };
  }
}
