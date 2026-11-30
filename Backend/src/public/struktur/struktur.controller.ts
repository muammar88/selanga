import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { StrukturService } from './struktur.service';

@Controller('public/struktur')
@UseGuards(ThrottlerGuard)
export class StrukturController {
  constructor(private readonly strukturService: StrukturService) {}

  @Get(':sekolahUuid')
  async getStruktur(
    @Param('sekolahUuid', ParseUUIDPipe) uuid: string,
  ) {
    return this.strukturService.getStrukturBySekolah(uuid);
  }
}
