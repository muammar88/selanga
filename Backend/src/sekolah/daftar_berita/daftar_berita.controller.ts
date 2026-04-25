import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  UseGuards,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DaftarBeritaService } from './daftar_berita.service';
import { CreateBeritaDto } from './dto/create-berita.dto';
import { UpdateBeritaDto } from './dto/update-berita.dto';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { FindBeritaPipe } from './pipes/berita-find.pipe';
import { BeritaEntity } from './entities/berita.entity';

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
  @UseInterceptors(FileInterceptor('thumbnail'))
  async create(
    @Param('sekolah_uuid') uuid: string,
    @Body() createBeritaDto: CreateBeritaDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }), // 2MB
          new FileTypeValidator({ fileType: '.(png|jpeg|jpg)' }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ) {
    return this.daftarBeritaService.create(uuid, createBeritaDto, file);
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('thumbnail'))
  async update(
    @Param('id') id: string,
    @Body() updateBeritaDto: UpdateBeritaDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }), // 2MB
          new FileTypeValidator({ fileType: '.(png|jpeg|jpg)' }),
        ],
        fileIsRequired: false,
      }),
    )
    file?: Express.Multer.File,
  ) {
    return this.daftarBeritaService.update(+id, updateBeritaDto, file);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.daftarBeritaService.remove(+id);
  }

  @Get('tags')
  async getTags(@Param('sekolah_uuid') uuid: string) {
    return this.daftarBeritaService.getTags(uuid);
  }
}
