import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { StatusPengumuman } from '@prisma/client';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreatePengumumanDto } from './dto/create-pengumuman.dto';
import { UpdatePengumumanDto } from './dto/update-pengumuman.dto';
import { PengumumanService } from './pengumuman.service';

@Controller('sekolah/:uuid/pengumuman')
@UseGuards(JwtSekolahAuthGuard)
export class PengumumanController {
  constructor(private readonly pengumumanService: PengumumanService) {}

  @Get()
  findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('status') status?: StatusPengumuman,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.pengumumanService.findAll(
      sekolah_id,
      search,
      status,
      page,
      limit,
    );
  }

  @Post()
  @LogActivity({
    description: (req, res) =>
      `Pengumuman "${res?.data?.title ?? ''}" ditambahkan`,
    module: 'pengumuman',
    action: 'create',
  })
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() dto: CreatePengumumanDto,
  ) {
    const result = await this.pengumumanService.create(sekolah_id, dto);
    return { data: result };
  }

  @Patch(':id')
  @LogActivity({
    description: (req, res) => {
      const name = res?.data?.title ?? `ID: ${req.params?.id}`;
      return `Pengumuman "${name}" diperbarui`;
    },
    module: 'pengumuman',
    action: 'update',
  })
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePengumumanDto,
  ) {
    const result = await this.pengumumanService.update(id, sekolah_id, dto);
    return { data: result };
  }

  @Delete(':id')
  @LogActivity({
    description: (req) => `Pengumuman ID: ${req.params?.id} dihapus`,
    module: 'pengumuman',
    action: 'delete',
  })
  remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.pengumumanService.remove(id, sekolah_id);
  }

  @Patch(':id/publish')
  @LogActivity({
    description: (req, res) =>
      `Pengumuman "${res?.data?.title ?? ''}" dipublish`,
    module: 'pengumuman',
    action: 'publish',
  })
  async publish(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const result = await this.pengumumanService.publish(id, sekolah_id);
    return { data: result };
  }

  @Patch(':id/archive')
  @LogActivity({
    description: (req, res) =>
      `Pengumuman "${res?.data?.title ?? ''}" diarsipkan`,
    module: 'pengumuman',
    action: 'archive',
  })
  async archive(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const result = await this.pengumumanService.archive(id, sekolah_id);
    return { data: result };
  }
}
