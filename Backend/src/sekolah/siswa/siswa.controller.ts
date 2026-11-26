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
  ParseIntPipe,
  ParseFilePipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateSiswaDto } from './dto/create.dto';
import { PrintSiswaDataDto } from './dto/print-data.dto';
import { UpdateSiswaDto } from './dto/update.dto';
import { SiswaEntity } from './entities/siswa.entity';
import { FindSiswaPipe } from './pipes/siswa-find.pipe';
import { SiswaService } from './siswa.service';

@Controller('sekolah/:sekolah_uuid/siswa')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class SiswaController {
  constructor(private readonly siswaService: SiswaService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('kelas_id') kelasId?: string,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const parsedPage = this.parsePositiveInteger(page, 1, 'page');
    const parsedLimit = this.parsePositiveInteger(limit, 10, 'limit', 100);
    let kelasFilter: number | null | undefined;
    if (kelasId === 'unassigned') {
      kelasFilter = null;
    } else if (kelasId !== undefined) {
      kelasFilter = this.parsePositiveInteger(kelasId, 1, 'kelas_id');
    }

    const feed = await this.siswaService.findAll(
      sekolah_id,
      search,
      parsedPage,
      parsedLimit,
      kelasFilter,
    );

    return feed;
  }

  private parsePositiveInteger(
    value: string | undefined,
    fallback: number,
    field: string,
    max?: number,
  ): number {
    if (value === undefined) return fallback;
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(`${field} harus berupa bilangan bulat positif`);
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1 || (max && parsed > max)) {
      throw new BadRequestException(
        max
          ? `${field} harus antara 1 dan ${max}`
          : `${field} harus berupa bilangan bulat positif`,
      );
    }
    return parsed;
  }

  @Get('options')
  async getOptions(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ): Promise<{ data: any }> {
    const result = await this.siswaService.getOptions(sekolah_id);
    return { data: result };
  }

  @Get(':id')
  findOne(@Param('id', FindSiswaPipe) siswa: SiswaEntity) {
    return { data: siswa };
  }

  @Get(':id/qr')
  async getQr(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return {
      data: await this.siswaService.getQr(sekolah_id, id),
    };
  }

  @Post('print-data')
  async preparePrintData(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() dto: PrintSiswaDataDto,
  ) {
    return {
      data: await this.siswaService.preparePrintData(sekolah_id, dto.ids),
    };
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('photo'),
    new ImageProcessorInterceptor({
      width: 500,
      height: 500,
      format: 'jpeg',
      quality: 90,
    }),
  )
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createSiswaDto: CreateSiswaDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }),
          new FileTypeValidator({ fileType: /image\/(png|jpeg|jpg|webp)/ }),
        ],
        fileIsRequired: false,
        exceptionFactory: (error) => {
          if (error.includes('expected type is')) {
            return new BadRequestException(
              'Tipe file tidak didukung. Harap upload format PNG, JPG, atau JPEG.',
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
    photo: Express.Multer.File,
  ): Promise<{ data: SiswaEntity }> {
    const result = await this.siswaService.create(
      sekolah_id,
      createSiswaDto,
      photo,
    );
    return { data: result };
  }

  @Put(':id')
  @UseInterceptors(
    FileInterceptor('photo'),
    new ImageProcessorInterceptor({
      width: 500,
      height: 500,
      format: 'jpeg',
      quality: 90,
    }),
  )
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindSiswaPipe) siswa: SiswaEntity,
    @Body() updateSiswaDto: UpdateSiswaDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 2 }),
          new FileTypeValidator({ fileType: /image\/(png|jpeg|jpg|webp)/ }),
        ],
        fileIsRequired: false,
        exceptionFactory: (error) => {
          if (error.includes('expected type is')) {
            return new BadRequestException(
              'Tipe file tidak didukung. Harap upload format PNG, JPG, atau JPEG.',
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
    photo: Express.Multer.File,
  ): Promise<{ data: SiswaEntity }> {
    const result = await this.siswaService.update(
      sekolah_id,
      siswa,
      updateSiswaDto,
      photo,
    );
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindSiswaPipe) siswa: SiswaEntity,
  ): Promise<void> {
    return this.siswaService.remove(sekolah_id, siswa);
  }

  @Put(':id/promote')
  @LogActivity({
    description: (req, res) => {
      const name = res?.data?.name ?? `ID: ${req.params?.id}`;
      const level = req.body?.level ?? '-';
      return `Siswa "${name}" dipromosikan ke kelas ${level}`;
    },
    module: 'siswa',
    action: 'promote',
  })
  async promote(
    @Param('id', FindSiswaPipe) siswa: SiswaEntity,
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() body: { level: number; kelas_id?: number },
  ) {
    const result = await this.siswaService.promote(siswa.id, sekolah_id, body);
    return { data: result };
  }
}
