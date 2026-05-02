import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { RiwayatPembayaranSppService } from './riwayat-pembayaran-spp.service';

@Controller('sekolah/:sekolah_uuid/riwayat-pembayaran-spp')
@UseGuards(JwtSekolahAuthGuard)
export class RiwayatPembayaranSppController {
  constructor(private readonly sppService: RiwayatPembayaranSppService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return await this.sppService.findAll(
      sekolah_id,
      search,
      cursor ? parseInt(cursor, 10) : undefined,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('detail/:id')
  async getDetailTransaction(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return await this.sppService.findOneTransaction(sekolah_id, id);
  }
}
