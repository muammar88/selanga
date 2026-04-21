// import {
//   Controller,
//   Get,
//   Post,
//   Body,
//   Patch,
//   Param,
//   Delete,
// } from '@nestjs/common';
import { TahunAjaranService } from './tahun_ajaran.service';
import { CreateTahunAjaranDto } from './dto/create-tahun_ajaran.dto';
import { UpdateTahunAjaranDto } from './dto/update-tahun_ajaran.dto';

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
// import { PpdbService } from './ppdb.service';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
// import { CreatePpdbDto } from './dto/create-ppdb.dto';
// import { UpdatePpdbDto } from './dto/update-ppdb.dto';

@Controller('sekolah/:uuid/tahun-ajaran')
@UseGuards(JwtSekolahAuthGuard)

// @Controller('tahun-ajaran')
export class TahunAjaranController {
  constructor(private readonly tahunAjaranService: TahunAjaranService) {}

  // @Post()
  // create(@Body() createTahunAjaranDto: CreateTahunAjaranDto) {
  //   return this.tahunAjaranService.create(createTahunAjaranDto);
  // }

  @Get('options')
  findAll(@Param('uuid') uuid: string) {
    return this.tahunAjaranService.findAllOption(uuid);
  }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.tahunAjaranService.findOne(+id);
  // }

  // @Patch(':id')
  // update(
  //   @Param('id') id: string,
  //   @Body() updateTahunAjaranDto: UpdateTahunAjaranDto,
  // ) {
  //   return this.tahunAjaranService.update(+id, updateTahunAjaranDto);
  // }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.tahunAjaranService.remove(+id);
  // }
}
