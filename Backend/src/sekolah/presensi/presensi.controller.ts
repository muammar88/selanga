import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { FindAllPagesDto } from '../common/dto/find-all-pages.dto';
import {
  JwtSekolahAuthGuard,
  SekolahAdminGuard,
} from '../common/guards/jwt-auth.guard';
import { CreatePresensiDto } from './dto/create-presensi.dto';
import { FindPresensiPipe } from './pipes/presensi-find.pipe';
import { PresensiService } from './presensi.service';

@Controller('sekolah/:uuid/presensi')
@UseGuards(JwtSekolahAuthGuard, SekolahAdminGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PresensiController {
  constructor(private readonly presensiService: PresensiService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindAllPagesDto,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const { date_start, date_end, page, limit } = query;
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    return this.presensiService.findAll(
      sekolah_id,
      date_start,
      date_end,
      !isNaN(parsedPage) && parsedPage > 0 ? parsedPage : 1,
      !isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10,
    );
  }

  @Get('get_data_pegawai')
  async findDataPegawai(@CurrentSekolah('sekolah_id') sekolah_id: number) {
    return this.presensiService.findDataPegawai(sekolah_id);
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createPresensiDto: CreatePresensiDto,
  ): Promise<{ data: any }> {
    const result = await this.presensiService.create(
      Number(sekolah_id),
      createPresensiDto,
    );
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', FindPresensiPipe) presensi: any): Promise<void> {
    return this.presensiService.remove(presensi.id);
  }
}
