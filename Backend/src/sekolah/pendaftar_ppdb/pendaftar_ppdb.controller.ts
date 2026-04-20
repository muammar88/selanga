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
// import { CreatePendaftarPpdbDto } from './dto/create-pendaftar_ppdb.dto';
// import { UpdatePendaftarPpdbDto } from './dto/update-pendaftar_ppdb.dto';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';

// @Controller('pendaftar-ppdb')
@Controller('sekolah/:uuid/pendaftar-ppdb')
@UseGuards(JwtSekolahAuthGuard)
export class PendaftarPpdbController {
  constructor(private readonly pendaftarPpdbService: PendaftarPpdbService) {}

  // @Post()
  // create(@Body() createPendaftarPpdbDto: CreatePendaftarPpdbDto) {
  //   return this.pendaftarPpdbService.create(createPendaftarPpdbDto);
  // }

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.pendaftarPpdbService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.pendaftarPpdbService.findOne(+id);
  // }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updatePendaftarPpdbDto: UpdatePendaftarPpdbDto) {
  //   return this.pendaftarPpdbService.update(+id, updatePendaftarPpdbDto);
  // }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.pendaftarPpdbService.remove(+id);
  }
}
