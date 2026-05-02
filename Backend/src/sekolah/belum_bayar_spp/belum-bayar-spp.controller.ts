import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { BelumBayarSppService } from './belum-bayar-spp.service';

@Controller('sekolah/:sekolah_uuid/belum-bayar-spp')
@UseGuards(JwtSekolahAuthGuard)
export class BelumBayarSppController {
  constructor(private readonly sppService: BelumBayarSppService) {}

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
}
