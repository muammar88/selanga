import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseIntPipe,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { DaftarBeritaService } from './daftar_berita.service';
import { CreateBeritaDto } from './dto/create-berita.dto';
import { UpdateBeritaDto } from './dto/update-berita.dto';
import { BeritaEntity } from './entities/berita.entity';
import { FindBeritaPipe } from './pipes/berita-find.pipe';

@Controller('sekolah/:sekolah_uuid/berita')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class DaftarBeritaController {
  constructor(private readonly daftarBeritaService: DaftarBeritaService) {}

  @Get()
  async findAll(
    @Param('sekolah_uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.daftarBeritaService.findAll(
      uuid,
      search,
      page ? +page : 1,
      limit ? +limit : 10,
    );
  }

  @Get('detail/:id')
  async findOne(@Param('id', FindBeritaPipe) berita: BeritaEntity) {
    return { data: berita };
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('thumbnail'),
    new ImageProcessorInterceptor({ width: 1000, quality: 80, format: 'webp' }),
  )
  async create(
    @Param('sekolah_uuid') uuid: string,
    @Body() createBeritaDto: CreateBeritaDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }), // 2MB
          new FileTypeValidator({ fileType: '.(png|jpeg|jpg|webp)' }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ) {
    return this.daftarBeritaService.create(uuid, createBeritaDto, file);
  }

  @Patch(':id')
  @UseInterceptors(
    FileInterceptor('thumbnail'),
    new ImageProcessorInterceptor({ width: 1000, quality: 80, format: 'webp' }),
  )
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateBeritaDto: UpdateBeritaDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }), // 2MB
          new FileTypeValidator({ fileType: '.(png|jpeg|jpg|webp)' }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ) {
    return this.daftarBeritaService.update(
      id,
      sekolah_id,
      updateBeritaDto,
      file,
    );
  }

  @Delete(':id')
  async remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.daftarBeritaService.remove(id, sekolah_id);
  }

  @Get('tags')
  async getTags(@Param('sekolah_uuid') uuid: string) {
    return this.daftarBeritaService.getTags(uuid);
  }
}
