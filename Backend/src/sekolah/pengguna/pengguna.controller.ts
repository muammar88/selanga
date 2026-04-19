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
import { PenggunaService } from './pengguna.service';
import { CreatePenggunaDto } from './dto/create-pengguna.dto';
import { UpdatePenggunaDto } from './dto/update-pengguna.dto';
import { PenggunaEntity } from './entities/pengguna.entity';
import { FindPenggunaPipe } from './pipes/pengguna-find.pipe';

@Controller('sekolah/:sekolah_uuid/pengguna')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PenggunaController {
  constructor(private readonly penggunaService: PenggunaService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: PenggunaEntity[]; total: number } }> {
    return this.penggunaService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get(':id')
  async findOne(@Param('id', FindPenggunaPipe) pengguna: PenggunaEntity) {
    return { data: pengguna };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createPenggunaDto: CreatePenggunaDto,
  ): Promise<PenggunaEntity> {
    return this.penggunaService.create(sekolah_id, createPenggunaDto);
  }

  @Put(':id')
  async update(
    @Param('id', FindPenggunaPipe) pengguna: PenggunaEntity,
    @Body() updatePenggunaDto: UpdatePenggunaDto,
  ): Promise<PenggunaEntity> {
    return this.penggunaService.update(pengguna, updatePenggunaDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindPenggunaPipe) pengguna: PenggunaEntity,
  ): Promise<void> {
    return this.penggunaService.remove(pengguna);
  }
}
