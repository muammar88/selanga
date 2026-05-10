import { Controller, Get, Param } from '@nestjs/common';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { PublicLandingService } from './public-landing.service';

@Controller('public/landing')
export class PublicLandingController {
  constructor(private readonly publicLandingService: PublicLandingService) {}

  @Get(':uuid')
  async getLandingData(@Param('uuid', FindSekolahPipe) sekolah: any) {
    return { data: sekolah };
  }
}
