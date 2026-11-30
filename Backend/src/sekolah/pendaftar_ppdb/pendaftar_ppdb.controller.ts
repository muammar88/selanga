import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateDto } from './dto/create.dto';
import { UpdatePendaftarPpdbDto } from './dto/update.dto';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { CreatePipe } from './pipes/create.pipe';
import { FindIdPipe } from './pipes/find-id.pipe';
import { UpdatePipe } from './pipes/update.pipe';

@Controller('sekolah/:uuid/pendaftar-ppdb')
@UseGuards(JwtSekolahAuthGuard)
export class PendaftarPpdbController {
  constructor(private readonly pendaftarPpdbService: PendaftarPpdbService) {}

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('ppdb_id') ppdb_id?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.pendaftarPpdbService.findAll(
      uuid,
      search,
      ppdb_id ? parseInt(ppdb_id, 10) : undefined,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Post()
  create(@Param('uuid') uuid: string, @Body(CreatePipe) createDto: CreateDto) {
    return this.pendaftarPpdbService.create(uuid, createDto);
  }

  @Get(':id')
  findOne(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindIdPipe) id: number,
  ) {
    return this.pendaftarPpdbService.findOne(id, sekolah_id);
  }

  @Patch(':id')
  update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindIdPipe) id: number,
    @Body(UpdatePipe) updatePendaftarPpdbDto: UpdatePendaftarPpdbDto,
  ) {
    return this.pendaftarPpdbService.update(
      id,
      sekolah_id,
      updatePendaftarPpdbDto,
    );
  }

  @Patch(':id/accept')
  @LogActivity({
    description: (req, res) => {
      const name = res?.name ?? res?.data?.name ?? `ID: ${req.params?.id}`;
      return `Pendaftar PPDB "${name}" diterima/diluluskan`;
    },
    module: 'pendaftar_ppdb',
    action: 'accept',
  })
  accept(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindIdPipe) id: number,
  ) {
    return this.pendaftarPpdbService.accept(id, sekolah_id);
  }

  @Delete(':id')
  remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', FindIdPipe) id: number,
  ) {
    return this.pendaftarPpdbService.remove(id, sekolah_id);
  }
}
