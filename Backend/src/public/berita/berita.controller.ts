import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { BeritaService } from './berita.service';

@UseGuards(ThrottlerGuard)
@Controller('public/berita/:uuid')
export class BeritaController {
  constructor(private readonly beritaService: BeritaService) {}

  @Get()
  findList(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('tag') tag?: string,
    @Query('sort') sort?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.beritaService.findList(
      uuid,
      search,
      tag,
      sort,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 6,
    );
  }

  @Get(':slug')
  findDetail(@Param('uuid') uuid: string, @Param('slug') slug: string) {
    return this.beritaService.findDetail(uuid, slug);
  }
}
