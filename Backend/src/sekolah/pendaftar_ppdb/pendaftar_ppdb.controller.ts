import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { CreateDto } from './dto/create.dto';
import { UpdatePendaftarPpdbDto } from './dto/update.dto';
import { CreatePipe } from './pipes/create.pipe';
import { UpdatePipe } from './pipes/update.pipe';
import { FindIdPipe } from './pipes/find-id.pipe';

import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';

// @Controller('pendaftar-ppdb')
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
  findOne(@Param('uuid') uuid: string, @Param('id', FindIdPipe) id: number) {
    return this.pendaftarPpdbService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
    @Body(UpdatePipe) updatePendaftarPpdbDto: UpdatePendaftarPpdbDto,
  ) {
    return this.pendaftarPpdbService.update(id, updatePendaftarPpdbDto);
  }

  @Patch(':id/accept')
  accept(@Param('uuid') uuid: string, @Param('id', FindIdPipe) id: number) {
    return this.pendaftarPpdbService.accept(id);
  }

  @Delete(':id')
  remove(@Param('uuid') uuid: string, @Param('id', FindIdPipe) id: number) {
    return this.pendaftarPpdbService.remove(id);
  }

}
