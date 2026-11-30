import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { PengumumanService } from './pengumuman.service';
import { GetPengumumanDto } from './dto/get-pengumuman.dto';

@Controller('public/pengumuman/:uuid')
@UseGuards(ThrottlerGuard)
export class PengumumanController {
  constructor(private readonly pengumumanService: PengumumanService) {}

  @Get()
  async findList(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query() query: GetPengumumanDto,
  ) {
    return this.pengumumanService.findList(uuid, query);
  }

  @Get(':idOrSlug')
  async findDetail(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Param('idOrSlug') idOrSlug: string,
  ) {
    return this.pengumumanService.findDetail(uuid, idOrSlug);
  }
}
