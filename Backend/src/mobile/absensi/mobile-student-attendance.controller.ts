import {
  Body,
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
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentMobileUser } from '../common/decorators/current-mobile-user.decorator';
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import { MobileAttendanceIdentity } from './attendance-support';
import {
  AttendanceHistoryQueryDto,
  SaveStudentAttendanceDto,
  ScanStudentAttendanceDto,
  StudentHistoryQueryDto,
  StudentRosterQueryDto,
} from './dto/attendance-query.dto';
import { MobileStudentAttendanceService } from './mobile-student-attendance.service';

type MobileUser = {
  id: number;
  sekolah_id: number;
  sekolah_uuid: string;
};

@ApiTags('Mobile Absensi Siswa')
@ApiBearerAuth()
@ApiParam({ name: 'uuid', description: 'UUID sekolah pada sesi mobile' })
@UseGuards(JwtMobileAuthGuard)
@Controller('mobile/:uuid/absensi-siswa')
export class MobileStudentAttendanceController {
  constructor(
    private readonly attendanceService: MobileStudentAttendanceService,
  ) {}

  @ApiOperation({
    summary:
      'Pilihan kategori, jenis umum, dan jadwal guru pada tanggal sekolah hari ini',
  })
  @Get('opsi')
  async getScanOptions(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.attendanceService.getScanOptions(this.identity(user)),
    };
  }

  @ApiOperation({
    summary: 'Catat satu kehadiran siswa dari QR dan konteks absensi',
  })
  @Post('scan')
  @HttpCode(HttpStatus.OK)
  async scanStudent(
    @CurrentMobileUser() user: MobileUser,
    @Body() body: ScanStudentAttendanceDto,
  ) {
    return {
      data: await this.attendanceService.scanStudent(this.identity(user), body),
    };
  }

  @ApiOperation({
    summary: 'Kelas dan jadwal mengajar yang dimiliki pegawai sesi',
  })
  @Get('kelas')
  async getClasses(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.attendanceService.getClasses(this.identity(user)),
    };
  }

  @ApiOperation({
    summary: 'Kelas yang pernah diajar dan dapat dibuka pada riwayat',
  })
  @Get('kelas-riwayat')
  async getHistoryClasses(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.attendanceService.getHistoryClasses(this.identity(user)),
    };
  }

  @ApiOperation({
    summary: 'Opsi tahun ajaran sekolah untuk riwayat umum',
  })
  @Get('opsi-riwayat')
  async getHistoryOptions(@CurrentMobileUser() user: MobileUser) {
    return {
      data: await this.attendanceService.getHistoryOptions(this.identity(user)),
    };
  }

  @ApiOperation({
    summary: 'Riwayat absensi siswa untuk kelas yang diajar',
  })
  @Get('riwayat')
  async getHistory(
    @CurrentMobileUser() user: MobileUser,
    @Query() query: StudentHistoryQueryDto,
  ) {
    return {
      data: await this.attendanceService.getHistory(this.identity(user), query),
    };
  }

  @ApiOperation({
    summary: 'Riwayat kehadiran dari absensi umum pada satu bulan',
  })
  @Get('riwayat-umum')
  async getGeneralHistory(
    @CurrentMobileUser() user: MobileUser,
    @Query() query: AttendanceHistoryQueryDto,
  ) {
    return {
      data: await this.attendanceService.getGeneralHistory(
        this.identity(user),
        query,
      ),
    };
  }

  @ApiOperation({
    summary: 'Roster aktif dan absensi tersimpan pada satu jadwal',
  })
  @Get()
  async getRoster(
    @CurrentMobileUser() user: MobileUser,
    @Query() query: StudentRosterQueryDto,
  ) {
    return {
      data: await this.attendanceService.getRoster(this.identity(user), query),
    };
  }

  @ApiOperation({
    summary: 'Simpan batch absensi siswa secara atomik untuk jadwal hari ini',
  })
  @Post()
  @HttpCode(HttpStatus.OK)
  async saveRoster(
    @CurrentMobileUser() user: MobileUser,
    @Body() body: SaveStudentAttendanceDto,
  ) {
    return {
      data: await this.attendanceService.saveRoster(this.identity(user), body),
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
