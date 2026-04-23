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
  create(@Param('uuid') uuid: string, @Body() createDto: CreateDto) {
    return this.pendaftarPpdbService.create(uuid, createDto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.pendaftarPpdbService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePendaftarPpdbDto: UpdatePendaftarPpdbDto,
  ) {
    return this.pendaftarPpdbService.update(+id, updatePendaftarPpdbDto);
  }

  @Patch(':id/accept')
  accept(@Param('id') id: string) {
    return this.pendaftarPpdbService.accept(+id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.pendaftarPpdbService.remove(+id);
  }

}
