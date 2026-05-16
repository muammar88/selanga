import { Controller, Get, Param, Query, ParseIntPipe } from '@nestjs/common';
import { GalleryService } from './gallery.service';

@Controller('public/gallery/:uuid')
export class GalleryController {
  constructor(private readonly galleryService: GalleryService) {}

  @Get()
  async findList(
    @Param('uuid') uuid: string,
    @Query() query: any,
  ) {
    return this.galleryService.findList(uuid, query);
  }

  @Get(':id')
  async findDetail(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.galleryService.findDetail(uuid, id);
  }
}
