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
import { DaftarRuanganService } from './daftar_ruangan.service';
import { CreateDaftarRuanganDto } from './dto/create-daftar-ruangan.dto';
import { UpdateDaftarRuanganDto } from './dto/update-daftar-ruangan.dto';
import { DaftarRuanganEntity } from './entities/daftar-ruangan.entity';
import { FindDaftarRuanganPipe } from './pipes/daftar-ruangan-find.pipe';

@Controller('sekolah/:sekolah_uuid/daftar-ruangan')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class DaftarRuanganController {
  constructor(private readonly daftarRuanganService: DaftarRuanganService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: DaftarRuanganEntity[]; total: number } }> {
    const feed = await this.daftarRuanganService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get('options')
  async getOptions(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ): Promise<{ data: any }> {
    const result = await this.daftarRuanganService.getOptions(sekolah_id);
    return { data: result };
  }

  @Get(':id')
  async findOne(@Param('id', FindDaftarRuanganPipe) room: DaftarRuanganEntity) {
    return { data: room };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createDaftarRuanganDto: CreateDaftarRuanganDto,
  ): Promise<DaftarRuanganEntity> {
    return this.daftarRuanganService.create(sekolah_id, createDaftarRuanganDto);
  }

  @Put(':id')
  async update(
    @Param('id', FindDaftarRuanganPipe) room: DaftarRuanganEntity,
    @Body() updateDaftarRuanganDto: UpdateDaftarRuanganDto,
  ): Promise<DaftarRuanganEntity> {
    return this.daftarRuanganService.update(room, updateDaftarRuanganDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindDaftarRuanganPipe) room: DaftarRuanganEntity,
  ): Promise<void> {
    return this.daftarRuanganService.remove(room);
  }
}
