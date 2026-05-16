import { Controller, Get, Param, Query, ParseIntPipe } from '@nestjs/common';
import { PengumumanService } from './pengumuman.service';
import { GetPengumumanDto } from './dto/get-pengumuman.dto';

@Controller('public/pengumuman/:uuid')
export class PengumumanController {
  constructor(private readonly pengumumanService: PengumumanService) {}

  @Get()
  async findList(
    @Param('uuid') uuid: string,
    @Query() query: GetPengumumanDto,
  ) {
    return this.pengumumanService.findList(uuid, query);
  }

  @Get(':idOrSlug')
  async findDetail(
    @Param('uuid') uuid: string,
    @Param('idOrSlug') idOrSlug: string,
  ) {
    return this.pengumumanService.findDetail(uuid, idOrSlug);
  }
}
