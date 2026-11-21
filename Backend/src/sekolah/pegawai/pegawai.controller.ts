import {
  Body,
  BadRequestException,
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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { CreatePegawaiDto } from './dto/create-pegawai.dto';
import { UpdatePegawaiDto } from './dto/update-pegawai.dto';
import { PegawaiEntity } from './entities/pegawai.entity';
import { PegawaiService } from './pegawai.service';
import { FindPegawaiPipe } from './pipes/pegawai-find.pipe';
import {
  PEGAWAI_PHOTO_MAX_BYTES,
  PEGAWAI_PHOTO_MAX_PIXELS,
} from './pegawai-photo';

@Controller('sekolah/:sekolah_uuid/pegawai')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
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

  @Get('options')
  async getOptions(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ): Promise<{ data: any }> {
    const result = await this.pegawaiService.getOptions(sekolah_id);
    return { data: result };
  }

  @Get(':id')
  findOne(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindPegawaiPipe) pegawai: PegawaiEntity,
  ) {
    return { data: this.pegawaiService.toResponse(pegawai, sekolah_id) };
  }

  @Post()
  @UseGuards(SekolahAdminGuard)
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: memoryStorage(),
      limits: { fileSize: PEGAWAI_PHOTO_MAX_BYTES + 1, files: 1 },
    }),
    new ImageProcessorInterceptor({
      width: 512,
      height: 512,
      format: 'webp',
      quality: 80,
      withoutEnlargement: true,
      maxInputBytes: PEGAWAI_PHOTO_MAX_BYTES,
      maxInputPixels: PEGAWAI_PHOTO_MAX_PIXELS,
      allowedInputFormats: ['jpeg', 'png', 'webp'],
      rejectAnimated: true,
    }),
  )
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createPegawaiDto: CreatePegawaiDto,
    @UploadedFile() photo?: Express.Multer.File,
  ): Promise<{ data: PegawaiEntity }> {
    const result = await this.pegawaiService.create(
      sekolah_id,
      createPegawaiDto,
      photo,
    );
    return { data: this.pegawaiService.toResponse(result, sekolah_id) };
  }

  @Put(':id')
  @UseGuards(SekolahAdminGuard)
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: memoryStorage(),
      limits: { fileSize: PEGAWAI_PHOTO_MAX_BYTES + 1, files: 1 },
    }),
    new ImageProcessorInterceptor({
      width: 512,
      height: 512,
      format: 'webp',
      quality: 80,
      withoutEnlargement: true,
      maxInputBytes: PEGAWAI_PHOTO_MAX_BYTES,
      maxInputPixels: PEGAWAI_PHOTO_MAX_PIXELS,
      allowedInputFormats: ['jpeg', 'png', 'webp'],
      rejectAnimated: true,
    }),
  )
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindPegawaiPipe) pegawai: PegawaiEntity,
    @Body() updatePegawaiDto: UpdatePegawaiDto,
    @UploadedFile() photo?: Express.Multer.File,
  ): Promise<{ data: PegawaiEntity }> {
    if (photo && updatePegawaiDto.remove_photo) {
      throw new BadRequestException(
        'Pilih salah satu: ganti foto atau hapus foto.',
      );
    }
    const result = await this.pegawaiService.update(
      pegawai,
      updatePegawaiDto,
      photo,
      sekolah_id,
    );
    return { data: result };
  }

  @Delete(':id')
  @UseGuards(SekolahAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindPegawaiPipe) pegawai: PegawaiEntity,
  ): Promise<void> {
    return this.pegawaiService.remove(pegawai, sekolah_id);
  }
}
