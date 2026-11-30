import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { LaporanPpdbService } from './laporan_ppdb.service';
import { LaporanPipe } from './pipes/laporan.pipe';
import { SummaryQueryDto } from './dto/summary_query.dto';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('sekolah/:uuid/laporan-ppdb')
@UseGuards(JwtSekolahAuthGuard)
export class LaporanPpdbController {
  constructor(private readonly laporanPpdbService: LaporanPpdbService) {}

  @Get('summary')
  @UsePipes(new ValidationPipe({ transform: true }), LaporanPipe)
  async getSummary(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query() query: SummaryQueryDto,
  ) {
    return this.laporanPpdbService.getSummary(uuid, query.ppdb_id);
  }

  @Get('periods')
  async getPeriods(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.laporanPpdbService.getPpdbPeriods(uuid);
  }
}
