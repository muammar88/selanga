import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
} from '../common/guards/jwt-auth.guard';
import { CreateDto } from './dto/create.dto';
import { UpdateDto } from './dto/update.dto';
import { CreatePipe } from './pipes/create.pipe';
import { FindIdPipe } from './pipes/find-id.pipe';
import { UpdatePipe } from './pipes/update.pipe';
import { UpdateSyaratUmumDto } from './dto/syarat-umum.dto';
import { PpdbService } from './ppdb.service';
import { Response } from 'express';

@Controller('sekolah/:uuid/ppdb')
@UseGuards(JwtSekolahAuthGuard)
export class PpdbController {
  constructor(private readonly ppdbService: PpdbService) {}

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ppdbService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get(':id')
  findOne(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.ppdbService.findOne(uuid, +id);
  }

  @Get(':id/pendaftar/:pendaftarId/berkas/:filename')
  @UseGuards(SekolahAdminGuard)
  async downloadPendaftarFile(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
    @Param('pendaftarId', ParseIntPipe) pendaftarId: number,
    @Param('filename') filename: string,
    @Res() response: Response,
  ) {
    const file = await this.ppdbService.downloadPendaftarFile(
      uuid,
      id,
      pendaftarId,
      filename,
    );

    response.setHeader('Content-Type', file.mimeType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.filename}"`,
    );
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('Content-Length', file.buffer.length);
    response.send(file.buffer);
  }

  @Post()
  async create(
    @Param('uuid') uuid: string,
    @Body(CreatePipe) createDto: CreateDto,
  ) {
    return await this.ppdbService.create(uuid, createDto);
  }

  @Put(':id')
  async update(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
    @Body(UpdatePipe) updateDto: UpdateDto,
  ) {
    return await this.ppdbService.update(id, uuid, updateDto);
  }

  @Post(':id/syarat-pdf')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadSyaratPdf(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1 * 1024 * 1024 }), // 1 MB
          new FileTypeValidator({ fileType: '.(pdf)' }),
        ],
        fileIsRequired: true,
      }),
    )
    file: Express.Multer.File,
  ) {
    return await this.ppdbService.uploadSyaratPdf(uuid, id, file);
  }

  @Patch(':id/activate')
  @LogActivity({
    description: (req, res) => {
      const name = res?.data?.name ?? res?.name ?? `ID: ${req.params?.id}`;
      return `Periode PPDB "${name}" diaktifkan`;
    },
    module: 'ppdb',
    action: 'activate',
  })
  async activate(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
  ) {
    return await this.ppdbService.activate(uuid, id);
  }

  @Patch(':id/deactivate')
  @LogActivity({
    description: (req, res) => {
      const name = res?.data?.name ?? res?.name ?? `ID: ${req.params?.id}`;
      return `Periode PPDB "${name}" dinonaktifkan`;
    },
    module: 'ppdb',
    action: 'deactivate',
  })
  async deactivate(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
  ) {
    return await this.ppdbService.deactivate(uuid, id);
  }

  @Patch(':id/alur/:alur_id/activate')
  @LogActivity({
    description: (req, res) => {
      return `Status Alur Pendaftaran diperbarui`;
    },
    module: 'ppdb',
    action: 'activate',
  })
  async activateAlur(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
    @Param('alur_id', ParseIntPipe) alur_id: number,
  ) {
    return await this.ppdbService.updateAlurStatus(uuid, id, alur_id);
  }

  @Put(':id/syarat-umum')
  @LogActivity({
    description: (req, res) => {
      return `Syarat Umum PPDB diperbarui`;
    },
    module: 'ppdb',
    action: 'update',
  })
  async updateSyaratUmum(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
    @Body() dto: UpdateSyaratUmumDto,
  ) {
    return await this.ppdbService.updateSyaratUmum(uuid, id, dto);
  }

  @Delete(':id')
  remove(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.ppdbService.remove(uuid, id);
  }
}
