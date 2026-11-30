import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LaporanUmumService } from '../../sekolah/laporan_umum/laporan_umum.service';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { AdminTabAccess } from '../common/admin-access.decorator';

@ApiTags('Administrator Laporan Umum')
@ApiBearerAuth()
@Controller('administrator/sekolah/:uuid/laporan-umum')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess('laporan_umum')
export class AdminLaporanUmumController {
  constructor(private readonly laporanUmumService: LaporanUmumService) {}

  @Get()
  @ApiOperation({ summary: 'Get Laporan Umum Data for Administrator' })
  @ApiParam({ name: 'uuid', description: 'Sekolah UUID' })
  @ApiQuery({ name: 'start_date', required: false, description: 'Start date for filtering (YYYY-MM-DD)' })
  @ApiQuery({ name: 'end_date', required: false, description: 'End date for filtering (YYYY-MM-DD)' })
  async getLaporanUmum(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query('start_date') start_date?: string,
    @Query('end_date') end_date?: string,
  ) {
    const data = await this.laporanUmumService.getLaporanUmum(uuid, start_date, end_date);
    return {
      status: 'success',
      data,
    };
  }
}
