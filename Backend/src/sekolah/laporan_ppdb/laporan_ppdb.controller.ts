import { Controller, Get, Param, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { LaporanPpdbService } from './laporan_ppdb.service';
import { LaporanPipe } from './pipes/laporan.pipe';
import { SummaryQueryDto } from './dto/summary_query.dto';

@Controller('sekolah/:uuid/laporan-ppdb')
export class LaporanPpdbController {
  constructor(private readonly laporanPpdbService: LaporanPpdbService) {}

  @Get('summary')
  @UsePipes(new ValidationPipe({ transform: true }), LaporanPipe)
  async getSummary(
    @Param('uuid') uuid: string,
    @Query() query: SummaryQueryDto,
  ) {
    return this.laporanPpdbService.getSummary(uuid, query.ppdb_id);
  }

  @Get('periods')
  async getPeriods(@Param('uuid') uuid: string) {
    return this.laporanPpdbService.getPpdbPeriods(uuid);
  }
}
