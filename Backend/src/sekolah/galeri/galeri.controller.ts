import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateGaleriDto } from './dto/create.dto';
import { UpdateGaleriDto } from './dto/update.dto';
import { GaleriEntity } from './entities/galeri.entity';
import { GaleriService } from './galeri.service';
import { FindGaleriPipe } from './pipes/galeri-find.pipe';

@Controller('sekolah/:sekolah_uuid/galeri')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class GaleriController {
  constructor(private readonly galeriService: GaleriService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: GaleriEntity[]; total: number } }> {
    const feed = await this.galeriService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get(':id')
  async findOne(@Param('id', FindGaleriPipe) rec: GaleriEntity) {
    return { data: rec };
  }

  @Post()
  @UseInterceptors(
    FilesInterceptor('photos'),
    new ImageProcessorInterceptor({ width: 1400, quality: 80, format: 'webp' }),
  )
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createGaleriDto: CreateGaleriDto,
    @UploadedFiles(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }), // 2 MB limit
          new FileTypeValidator({ fileType: /image\/(png|jpeg|jpg|webp)/ }), // allow webp
        ],
        fileIsRequired: false,
        exceptionFactory: (error) => {
          if (error.includes('expected type is')) {
            return new BadRequestException(
              'Tipe file tidak didukung. Harap upload format PNG, JPG, JPEG, atau WEBP.',
            );
          }
          if (error.includes('expected size is less than')) {
            return new BadRequestException(
              'Ukuran file terlalu besar. Maksimal 2 MB per file.',
            );
          }
          return new BadRequestException(error);
        },
      }),
    )
    files: Express.Multer.File[],
  ): Promise<{ data: GaleriEntity }> {
    const result = await this.galeriService.create(
      sekolah_id,
      createGaleriDto,
      files || [],
    );
    return { data: result };
  }

  @Put(':id')
  @UseInterceptors(
    FilesInterceptor('photos'),
    new ImageProcessorInterceptor({ width: 1400, quality: 80, format: 'webp' }),
  )
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindGaleriPipe) rec: GaleriEntity,
    @Body() updateGaleriDto: UpdateGaleriDto,
    @UploadedFiles(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }), // 2MB
          new FileTypeValidator({ fileType: /image\/(png|jpeg|jpg|webp)/ }), // allow webp
        ],
        fileIsRequired: false,
        exceptionFactory: (error) => {
          if (error.includes('expected type is')) {
            return new BadRequestException(
              'Tipe file tidak didukung. Harap upload format PNG, JPG, JPEG, atau WEBP.',
            );
          }
          if (error.includes('expected size is less than')) {
            return new BadRequestException(
              'Ukuran file terlalu besar. Maksimal 2 MB per file.',
            );
          }
          return new BadRequestException(error);
        },
      }),
    )
    files: Express.Multer.File[],
  ): Promise<{ data: GaleriEntity }> {
    const result = await this.galeriService.update(
      sekolah_id,
      rec,
      updateGaleriDto,
      files || [],
    );
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindGaleriPipe) rec: GaleriEntity,
  ): Promise<void> {
    return this.galeriService.remove(sekolah_id, rec);
  }
}
