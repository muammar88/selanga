import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { PublicBeritaQueryDto } from '../common/public-list-query.dto';
import { BeritaService } from './berita.service';

@UseGuards(ThrottlerGuard)
@Controller('public/berita/:uuid')
export class BeritaController {
  constructor(private readonly beritaService: BeritaService) {}

  @Get()
  findList(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query() query: PublicBeritaQueryDto,
  ) {
    return this.beritaService.findList(
      uuid,
      query.search,
      query.tag,
      query.sort,
      query.page,
      query.limit,
    );
  }

  @Get(':slug')
  findDetail(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Param('slug') slug: string,
  ) {
    return this.beritaService.findDetail(uuid, slug);
  }
}
