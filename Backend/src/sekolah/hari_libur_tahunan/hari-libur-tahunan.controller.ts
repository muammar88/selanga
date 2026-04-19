import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateHariLiburDto } from './dto/create-hari-libur-tahunan.dto';
import { UpdateHariLiburDto } from './dto/update-hari-libur-tahunan.dto';
import { HariLiburTahunanEntity } from './entities/hari-libur-tahunan.entity';
import { HariLiburTahunanService } from './hari-libur-tahunan.service';
import { FindHariLiburTahunanPipe } from './pipes/hari-libur-tahunan-find.pipe';

@Controller('sekolah/:sekolah_uuid/hari-libur-tahunan')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class HariLiburTahunanController {
  constructor(private readonly hariLiburService: HariLiburTahunanService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: HariLiburTahunanEntity[]; total: number } }> {
    const feed = await this.hariLiburService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get(':id')
  async findOne(
    @Param('id', FindHariLiburTahunanPipe) rec: HariLiburTahunanEntity,
  ) {
    return { data: rec };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createHariLiburDto: CreateHariLiburDto,
  ): Promise<{ data: HariLiburTahunanEntity }> {
    const result = await this.hariLiburService.create(
      sekolah_id,
      createHariLiburDto,
    );
    return { data: result };
  }

  @Put(':id')
  async update(
    @Param('id', FindHariLiburTahunanPipe) rec: HariLiburTahunanEntity,
    @Body() updateHariLiburDto: UpdateHariLiburDto,
  ): Promise<{ data: HariLiburTahunanEntity }> {
    const result = await this.hariLiburService.update(rec, updateHariLiburDto);
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindHariLiburTahunanPipe) rec: HariLiburTahunanEntity,
  ): Promise<void> {
    return this.hariLiburService.remove(rec);
  }
}
