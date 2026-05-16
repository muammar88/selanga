import { Controller, Get, Param } from '@nestjs/common';
import { StrukturService } from './struktur.service';

@Controller('public/struktur')
export class StrukturController {
  constructor(private readonly strukturService: StrukturService) {}

  @Get(':sekolahUuid')
  async getStruktur(@Param('sekolahUuid') uuid: string) {
    return this.strukturService.getStrukturBySekolah(uuid);
  }
}
