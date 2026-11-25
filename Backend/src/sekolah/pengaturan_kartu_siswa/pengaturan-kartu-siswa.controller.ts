import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Put,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { UpdatePengaturanKartuSiswaDto } from './dto/update.dto';
import { PengaturanKartuSiswaService } from './pengaturan-kartu-siswa.service';

@Controller('sekolah/:sekolah_uuid/pengaturan-kartu-siswa')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
export class PengaturanKartuSiswaController {
  constructor(private readonly service: PengaturanKartuSiswaService) {}

  @Get()
  async findOne(@CurrentSekolah('sekolah_id') sekolahId: number) {
    return { data: await this.service.findOne(sekolahId) };
  }

  @Get('assets/:asset')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async getAsset(
    @CurrentSekolah('sekolah_id') sekolahId: number,
    @Param('asset') asset: string,
  ) {
    const file = await this.service.getAsset(sekolahId, asset);
    return new StreamableFile(file.buffer, {
      type: file.type,
      disposition: 'inline',
      length: file.buffer.length,
    });
  }

  @Put()
  @UseGuards(SekolahAdminGuard)
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'background_depan', maxCount: 1 },
      { name: 'background_belakang', maxCount: 1 },
      { name: 'tanda_tangan', maxCount: 1 },
      { name: 'stempel', maxCount: 1 },
    ]),
    new ImageProcessorInterceptor({
      overrides: {
        background_depan: {
          format: 'webp',
          quality: 90,
          allowedInputFormats: ['jpeg', 'png', 'webp'],
          maxInputBytes: 2 * 1024 * 1024,
          maxInputPixels: 20_000_000,
          rejectAnimated: true,
        },
        background_belakang: {
          format: 'webp',
          quality: 90,
          allowedInputFormats: ['jpeg', 'png', 'webp'],
          maxInputBytes: 2 * 1024 * 1024,
          maxInputPixels: 20_000_000,
          rejectAnimated: true,
        },
        tanda_tangan: {
          format: 'png',
          allowedInputFormats: ['jpeg', 'png', 'webp'],
          maxInputBytes: 2 * 1024 * 1024,
          maxInputPixels: 20_000_000,
          rejectAnimated: true,
        },
        stempel: {
          format: 'png',
          allowedInputFormats: ['jpeg', 'png', 'webp'],
          maxInputBytes: 2 * 1024 * 1024,
          maxInputPixels: 20_000_000,
          rejectAnimated: true,
        },
      },
    }),
  )
  async update(
    @CurrentSekolah('sekolah_id') sekolahId: number,
    @Body() dto: UpdatePengaturanKartuSiswaDto,
    @UploadedFiles()
    files: {
      background_depan?: Express.Multer.File[];
      background_belakang?: Express.Multer.File[];
      tanda_tangan?: Express.Multer.File[];
      stempel?: Express.Multer.File[];
    },
  ) {
    return {
      data: await this.service.update(sekolahId, dto, {
        background_depan: files?.background_depan?.[0],
        background_belakang: files?.background_belakang?.[0],
        tanda_tangan: files?.tanda_tangan?.[0],
        stempel: files?.stempel?.[0],
      }),
    };
  }

  @Post('reset')
  @UseGuards(SekolahAdminGuard)
  async reset(@CurrentSekolah('sekolah_id') sekolahId: number) {
    return { data: await this.service.reset(sekolahId) };
  }
}
