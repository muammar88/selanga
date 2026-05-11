import {
  BadRequestException,
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Put,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { UpdatePengaturanUmumDto } from './dto/update.dto';
import { PengaturanUmumService } from './pengaturan-umum.service';

@Controller('sekolah/:sekolah_uuid/pengaturan-umum')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PengaturanUmumController {
  constructor(private readonly pengaturanUmumService: PengaturanUmumService) {}

  @Get()
  async findOne(@CurrentSekolah('sekolah_id') sekolah_id: number) {
    const result = await this.pengaturanUmumService.findOne(sekolah_id);
    return { data: result };
  }

  @Put()
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'logo', maxCount: 1 },
      { name: 'icon', maxCount: 1 },
    ]),
    new ImageProcessorInterceptor({
      overrides: {
        logo: { width: 500, height: 500, format: 'webp', quality: 80 },
        icon: { width: 256, height: 256, format: 'png' },
      },
    }),
  )
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() updateDto: UpdatePengaturanUmumDto,
    @UploadedFiles()
    files: { logo?: Express.Multer.File[]; icon?: Express.Multer.File[] },
  ): Promise<{ data: any }> {
    const logoFile = files?.logo?.[0];
    const iconFile = files?.icon?.[0];

    for (const file of [logoFile, iconFile]) {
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
    );
    return { data: result };
  }
}
