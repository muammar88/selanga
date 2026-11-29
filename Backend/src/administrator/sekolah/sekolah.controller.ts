import {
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
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Request } from 'express';
import { ImageProcessorInterceptor } from '../../common/interceptors/image-processor.interceptor';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateSekolahDto } from './dto/create-sekolah.dto';
import { UpdateSekolahDto } from './dto/update-sekolah.dto';
import { Sekolah } from './entities/sekolah.entity';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { SekolahService } from './sekolah.service';
import { SchoolDeletionService } from './school-deletion.service';
import { AdminTabAccess } from '../common/admin-access.decorator';

@Controller('sekolah')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess('daftar_sekolah')
@UseInterceptors(ClassSerializerInterceptor)
export class SekolahController {
  constructor(
    private readonly sekolahService: SekolahService,
    private readonly deletions: SchoolDeletionService,
  ) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const feed = await this.sekolahService.findAll(
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get('deletion-jobs/:jobId')
  async getDeletionStatus(@Param('jobId') jobId: string) {
    return { data: await this.deletions.getStatus(jobId) };
  }

  @Get(':id')
  findOne(@Param('id', FindSekolahPipe) sekolah: Sekolah) {
    return { data: sekolah };
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('logo', { storage: memoryStorage() }),
    new ImageProcessorInterceptor({ width: 400, format: 'webp', quality: 80 }),
  )
  async create(
    @Body() createSekolahDto: CreateSekolahDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }), // 2 MB
          new FileTypeValidator({ fileType: '.(jpg|jpeg|png|webp)' }),
        ],
        fileIsRequired: false,
      }),
    )
    file: Express.Multer.File,
    @Req() req: Request,
  ): Promise<Sekolah> {
    const actor = (req as any).user as {
      id: number;
      fullname?: string;
      username?: string;
    };
    return this.sekolahService.create(createSekolahDto, file, {
      id: actor.id,
      fullname: actor.fullname || actor.username || 'Administrator',
    });
  }

  @Put(':id')
  @UseInterceptors(
    FileInterceptor('logo', { storage: memoryStorage() }),
    new ImageProcessorInterceptor({ width: 400, format: 'webp', quality: 80 }),
  )
  async update(
    @Param('id', FindSekolahPipe) sekolah: Sekolah,
    @Body() updateSekolahDto: UpdateSekolahDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }), // 2 MB
          new FileTypeValidator({ fileType: '.(jpg|jpeg|png|webp)' }),
        ],
        fileIsRequired: false,
      }),
    )
    file: Express.Multer.File,
    @Req() req: Request,
  ): Promise<Sekolah> {
    const actor = (req as any).user as {
      id: number;
      fullname?: string;
      username?: string;
    };
    return this.sekolahService.update(sekolah, updateSekolahDto, file, {
      id: actor.id,
      fullname: actor.fullname || actor.username || 'Administrator',
    });
  }

  @Put(':id/meta')
  async updateMeta(
    @Param('id', FindSekolahPipe) sekolah: Sekolah,
    @Body() body: { meta: Record<string, any> },
  ): Promise<Sekolah> {
    return this.sekolahService.updateMeta(sekolah, body.meta);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.ACCEPTED)
  async remove(
    @Param('id', FindSekolahPipe) sekolah: Sekolah,
    @Req() req: Request,
  ) {
    const actor = (req as any).user as {
      id: number;
      fullname?: string;
      username?: string;
    };
    return {
      status: 'PENDING',
      data: await this.deletions.request(sekolah, {
        id: actor.id,
        fullname: actor.fullname || actor.username || 'Administrator',
      }),
    };
  }
}
