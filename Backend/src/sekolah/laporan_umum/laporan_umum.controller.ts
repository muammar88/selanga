import { Controller, Get, Query, UseGuards, Param, NotFoundException } from '@nestjs/common';
import { LaporanUmumService } from './laporan_umum.service';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';

@ApiTags('Laporan Umum')
@ApiBearerAuth()
@Controller('sekolah/:uuid/laporan-umum')
@UseGuards(JwtSekolahAuthGuard)
export class LaporanUmumController {
  constructor(private readonly laporanUmumService: LaporanUmumService) {}

  @Get()
  @ApiOperation({ summary: 'Get Laporan Umum Data' })
  @ApiParam({ name: 'uuid', description: 'Sekolah UUID' })
  @ApiQuery({ name: 'start_date', required: false, description: 'Start date for filtering (YYYY-MM-DD)' })
  @ApiQuery({ name: 'end_date', required: false, description: 'End date for filtering (YYYY-MM-DD)' })
  async getLaporanUmum(
    @Param('uuid') uuid: string,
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
