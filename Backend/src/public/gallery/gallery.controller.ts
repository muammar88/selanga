import {
  Controller,
  Get,
  Param,
  Query,
  ParseIntPipe,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { GalleryService } from './gallery.service';
import { PublicListQueryDto } from '../common/public-list-query.dto';

@Controller('public/gallery/:uuid')
@UseGuards(ThrottlerGuard)
export class GalleryController {
  constructor(private readonly galleryService: GalleryService) {}

  @Get()
  async findList(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query() query: PublicListQueryDto,
  ) {
    return this.galleryService.findList(uuid, query);
  }

  @Get(':id')
  async findDetail(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.galleryService.findDetail(uuid, id);
  }
}
