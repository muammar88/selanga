import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateJalurPpdbDto } from './dto/create-jalur-ppdb.dto';
import { UpdateJalurPpdbDto } from './dto/update-jalur-ppdb.dto';
import { JalurPpdbService } from './jalur-ppdb.service';
import { ValidateJalurPpdbPipe } from './pipes/validate-jalur-ppdb.pipe';

@Controller('sekolah/:sekolah_uuid/jalur-ppdb')
@UseGuards(JwtSekolahAuthGuard)
export class JalurPpdbController {
  constructor(private readonly jalurPpdbService: JalurPpdbService) {}

  @Get()
  async findAll(
    @Param('sekolah_uuid') sekolah_uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.jalurPpdbService.findAll(sekolah_uuid, search, page, limit);
  }

  @Post()
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async create(
    @Param('sekolah_uuid') sekolah_uuid: string,
    @Body() createDto: CreateJalurPpdbDto,
  ) {
    return this.jalurPpdbService.create(sekolah_uuid, createDto);
  }

  @Put(':id')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, skipMissingProperties: true }))
  async update(
    @Param('id', ValidateJalurPpdbPipe) item: any,
    @Body() updateDto: UpdateJalurPpdbDto,
  ) {
    return this.jalurPpdbService.update(item, updateDto);
  }

  @Put(':id/syarat')
  async updateSyarat(
    @Param('id', ValidateJalurPpdbPipe) item: any,
    @Body() dto: { descriptions: string[] },
  ) {
    return this.jalurPpdbService.updateSyarat(item, dto);
  }

  @Put(':id/jadwal')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, skipMissingProperties: true }))
  async updateJadwal(
    @Param('id', ValidateJalurPpdbPipe) item: any,
    @Body() dto: import('./dto/update-jalur-ppdb-jadwal.dto').UpdateJalurPpdbJadwalDto,
  ) {
    return this.jalurPpdbService.updateJadwal(item, dto);
  }

  @Delete(':id')
  async remove(@Param('id', ValidateJalurPpdbPipe) item: any) {
    return this.jalurPpdbService.remove(item);
  }
}
