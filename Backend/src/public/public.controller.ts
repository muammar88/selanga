import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { PublicService } from './public.service';

@UseGuards(ThrottlerGuard)
@Controller('public/landing/:uuid')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get()
  async getLandingData(
    @Param('uuid', ParseUUIDPipe, FindSekolahPipe) sekolah: any,
  ) {
    return { data: sekolah };
  }
}
