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
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
} from '../common/guards/jwt-auth.guard';
import { CreateWaktuKerjaDto } from './dto/create-waktu-kerja.dto';
import { UpdateWaktuKerjaDto } from './dto/update-waktu-kerja.dto';
import { WaktuKerjaEntity } from './entities/waktu-kerja.entity';
import { FindWaktuKerjaPipe } from './pipes/waktu-kerja-find.pipe';
import { WaktuKerjaService } from './waktu-kerja.service';

@Controller('sekolah/:sekolah_uuid/waktu-kerja')
@UseGuards(JwtSekolahAuthGuard, SekolahAdminGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class WaktuKerjaController {
  constructor(private readonly waktuKerjaService: WaktuKerjaService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const feed = await this.waktuKerjaService.findAll(sekolah_id);

    return feed;
  }

  @Get('hari-options')
  async getHariOptions() {
    return { data: await this.waktuKerjaService.getHariOptions() };
  }

  @Get(':id')
  async findOne(@Param('id', FindWaktuKerjaPipe) waktuKerja: WaktuKerjaEntity) {
    return { data: waktuKerja };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createWaktuKerjaDto: CreateWaktuKerjaDto,
  ): Promise<WaktuKerjaEntity> {
    return this.waktuKerjaService.create(sekolah_id, createWaktuKerjaDto);
  }

  @Put(':id')
  async update(
    @Param('id', FindWaktuKerjaPipe) waktuKerja: WaktuKerjaEntity,
    @Body() updateWaktuKerjaDto: UpdateWaktuKerjaDto,
  ): Promise<WaktuKerjaEntity> {
    return this.waktuKerjaService.update(waktuKerja, updateWaktuKerjaDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindWaktuKerjaPipe) waktuKerja: WaktuKerjaEntity,
  ): Promise<void> {
    return this.waktuKerjaService.remove(waktuKerja);
  }
}
