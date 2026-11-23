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
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { CreateTahunAjaranDto } from './dto/create.dto';
import { UpdateTahunAjaranDto } from './dto/update.dto';
import { TahunAjaranEntity } from './entities/tahun-ajaran.entity';
import { FindTahunAjaranPipe } from './pipes/tahun-ajaran-find.pipe';
import { TahunAjaranService } from './tahun-ajaran.service';

@Controller('sekolah/:uuid/tahun-ajaran')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class TahunAjaranController {
  constructor(private readonly tahunAjaranService: TahunAjaranService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.tahunAjaranService.findAll(sekolah_id, search, page, limit);
  }

  @Get('options')
  async findAllOption(@Param('uuid') uuid: string) {
    return this.tahunAjaranService.findAllOption(uuid);
  }

  @Get(':id')
  findOne(@Param('id', FindTahunAjaranPipe) rec: TahunAjaranEntity) {
    return { data: rec };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createTahunAjaranDto: CreateTahunAjaranDto,
  ) {
    const result = await this.tahunAjaranService.create(
      sekolah_id,
      createTahunAjaranDto,
    );
    return { data: result };
  }

  @Put(':id')
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindTahunAjaranPipe) rec: TahunAjaranEntity,
    @Body() updateTahunAjaranDto: UpdateTahunAjaranDto,
  ) {
    const result = await this.tahunAjaranService.update(
      rec,
      updateTahunAjaranDto,
      sekolah_id,
    );
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', FindTahunAjaranPipe) rec: TahunAjaranEntity) {
    return this.tahunAjaranService.remove(rec);
  }
}
