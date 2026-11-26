import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Patch,
  Post,
  Put,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { UpdatePengaturanUmumDto } from './dto/update.dto';
import { PengaturanUmumService } from './pengaturan-umum.service';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

@Controller('sekolah/:sekolah_uuid/pengaturan-umum')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PengaturanUmumController {
  constructor(private readonly pengaturanUmumService: PengaturanUmumService) {}

  @Get()
  async findOne(@CurrentSekolah('sekolah_id') sekolah_id: number) {
    const result = await this.pengaturanUmumService.findOne(sekolah_id);
    return { data: result };
  }

  @Put()
  @UseGuards(SekolahAdminGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'logo', maxCount: 1 },
        { name: 'icon', maxCount: 1 },
        { name: 'sidebar_building_image', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: MAX_IMAGE_BYTES,
          files: 3,
        },
      },
    ),
    new ImageProcessorInterceptor({
      overrides: {
        logo: { width: 500, height: 500, format: 'webp', quality: 80 },
        icon: { width: 256, height: 256, format: 'png' },
        sidebar_building_image: {
          width: 720,
          format: 'webp',
          quality: 80,
          maxInputBytes: MAX_IMAGE_BYTES,
          maxInputBytesMessage: 'Ukuran foto maksimal 2 MiB.',
          maxInputPixels: 20_000_000,
          maxInputPixelsMessage: 'Resolusi foto melebihi batas 20 juta piksel.',
          allowedInputFormats: ['jpeg', 'png', 'webp'],
          rejectAnimated: true,
        },
      },
    }),
  )
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() updateDto: UpdatePengaturanUmumDto,
    @UploadedFiles()
    files: {
      logo?: Express.Multer.File[];
      icon?: Express.Multer.File[];
      sidebar_building_image?: Express.Multer.File[];
    },
  ): Promise<{ data: any }> {
    const logoFile = files?.logo?.[0];
    const iconFile = files?.icon?.[0];
    const sidebarBuildingImage = files?.sidebar_building_image?.[0];

    if (
      sidebarBuildingImage &&
      updateDto.remove_sidebar_building_image === true
    ) {
      throw new BadRequestException(
        'Pilih salah satu: unggah foto bangunan baru atau hapus foto lama.',
      );
    }

    for (const file of [logoFile, iconFile, sidebarBuildingImage]) {
      if (file) {
        if (!/image\/(png|jpeg|jpg|webp)/.test(file.mimetype)) {
          throw new BadRequestException(
            'Tipe file tidak didukung. Harap upload format PNG, JPG, JPEG, atau WebP.',
          );
        }
        if (file.size > 1024 * 1024 * 2) {
          throw new BadRequestException(
            'Ukuran file terlalu besar. Maksimal 2 MB per file.',
          );
        }
      }
    }

    const result = await this.pengaturanUmumService.update(
      sekolah_id,
      updateDto,
      logoFile,
      iconFile,
      sidebarBuildingImage,
      updateDto.remove_sidebar_building_image === true,
    );
    return { data: result };
  }

  /**
   * PATCH /pengaturan-umum/meta
   * Update satu atau lebih key di dalam kolom meta (JSON).
   * Contoh body: { "prestasi": [...], "hero": {...} }
   */
  @Patch('meta')
  @UseGuards(SekolahAdminGuard)
  async updateMeta(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() metaPayload: Record<string, any>,
  ): Promise<{ data: any }> {
    const result = await this.pengaturanUmumService.updateMeta(
      sekolah_id,
      metaPayload,
    );
    return { data: result };
  }

  @Post('hero')
  @UseGuards(SekolahAdminGuard)
  @UseInterceptors(
    FileInterceptor('file'),
    new ImageProcessorInterceptor({
      overrides: {
        file: { width: 1920, height: 1080, format: 'webp', quality: 85 },
      },
    }),
  )
  async uploadHero(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('File tidak ditemukan');
    return await this.pengaturanUmumService.uploadHero(sekolah_id, file);
  }
}
