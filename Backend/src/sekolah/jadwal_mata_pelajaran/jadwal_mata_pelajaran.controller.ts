import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
  ParseIntPipe,
  Put,
} from '@nestjs/common';
import { JadwalMataPelajaranService } from './jadwal_mata_pelajaran.service';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal_mata_pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal_mata_pelajaran.dto';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';

// @Controller('jadwal-mata-pelajaran')
@Controller('sekolah/:uuid/jadwal-mata-pelajaran')
@UseGuards(JwtSekolahAuthGuard)
export class JadwalMataPelajaranController {
  constructor(
    private readonly jadwalMataPelajaranService: JadwalMataPelajaranService,
  ) {}

  // @Post()
  // create(@Body() createJadwalMataPelajaranDto: CreateJadwalMataPelajaranDto) {
  //   return this.jadwalMataPelajaranService.create(createJadwalMataPelajaranDto);
  // }

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    //  return this.mataPelajaranService.findAll(
    //   uuid,
    //   search,
    //   page ? parseInt(page, 10) : 1,
    //   limit ? parseInt(limit, 10) : 10,
    // );
    return this.jadwalMataPelajaranService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.jadwalMataPelajaranService.findOne(+id);
  // }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateJadwalMataPelajaranDto: UpdateJadwalMataPelajaranDto) {
  //   return this.jadwalMataPelajaranService.update(+id, updateJadwalMataPelajaranDto);
  // }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.jadwalMataPelajaranService.remove(+id);
  // }
}
