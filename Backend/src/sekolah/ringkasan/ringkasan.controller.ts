import {
  ClassSerializerInterceptor,
  Controller,
  Get,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import {
  HistoryPegawaiAbsensiTodayEntity,
  Ringkasan,
} from './entities/ringkasan.entity';
import { RingkasanService } from './ringkasan.service';

@Controller('sekolah/:uuid/ringkasan')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class RingkasanController {
  constructor(private readonly ringkasanService: RingkasanService) {}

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
