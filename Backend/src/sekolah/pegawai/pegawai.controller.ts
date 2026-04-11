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
import { CreatePegawaiDto } from './dto/create-pegawai.dto';
import { UpdatePegawaiDto } from './dto/update-pegawai.dto';
import { PegawaiEntity } from './entities/pegawai.entity';
import { PegawaiService } from './pegawai.service';
import { FindPegawaiPipe } from './pipes/pegawai-find.pipe';

@Controller('sekolah/:sekolah_uuid/pegawai')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PegawaiController {
  constructor(private readonly pegawaiService: PegawaiService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const feed = await this.pegawaiService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get(':id')
  findOne(@Param('id', FindPegawaiPipe) pegawai: PegawaiEntity) {
    return { data: pegawai };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createPegawaiDto: CreatePegawaiDto,
  ): Promise<PegawaiEntity> {
    return this.pegawaiService.create(sekolah_id, createPegawaiDto);
  }

  @Put(':id')
  async update(
    @Param('id', FindPegawaiPipe) pegawai: PegawaiEntity,
    @Body() updatePegawaiDto: UpdatePegawaiDto,
  ): Promise<PegawaiEntity> {
    return this.pegawaiService.update(pegawai, updatePegawaiDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindPegawaiPipe) pegawai: PegawaiEntity,
  ): Promise<void> {
    return this.pegawaiService.remove(pegawai);
  }
}
