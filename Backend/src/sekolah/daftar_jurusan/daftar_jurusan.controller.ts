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
import { DaftarJurusanService } from './daftar_jurusan.service';
import { CreateDaftarJurusanDto } from './dto/create-daftar-jurusan.dto';
import { UpdateDaftarJurusanDto } from './dto/update-daftar-jurusan.dto';
import { DaftarJurusanEntity } from './entities/daftar-jurusan.entity';
import { FindDaftarJurusanPipe } from './pipes/daftar-jurusan-find.pipe';

@Controller('sekolah/:sekolah_uuid/daftar-jurusan')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class DaftarJurusanController {
  constructor(private readonly daftarJurusanService: DaftarJurusanService) {}

  @Get('dropdown')
  async findAllForDropdown(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ): Promise<{ data: DaftarJurusanEntity[] }> {
    return this.daftarJurusanService.findAllForDropdown(sekolah_id);
  }

  @Get()
  async findAll(
    // @CurrentSekolah('id') sekolah_id: number,
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: DaftarJurusanEntity[]; total: number } }> {
    const feed = await this.daftarJurusanService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get(':id')
  async findOne(@Param('id', FindDaftarJurusanPipe) room: DaftarJurusanEntity) {
    return { data: room };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createDaftarJurusanDto: CreateDaftarJurusanDto,
  ): Promise<DaftarJurusanEntity> {
    return this.daftarJurusanService.create(sekolah_id, createDaftarJurusanDto);
  }

  @Put(':id')
  async update(
    @Param('id', FindDaftarJurusanPipe) room: DaftarJurusanEntity,
    @Body() updateDaftarJurusanDto: UpdateDaftarJurusanDto,
  ): Promise<DaftarJurusanEntity> {
    return this.daftarJurusanService.update(room, updateDaftarJurusanDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindDaftarJurusanPipe) room: DaftarJurusanEntity,
  ): Promise<void> {
    return this.daftarJurusanService.remove(room);
  }
}
