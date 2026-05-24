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
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateStrukturOrganisasiDto } from './dto/create-struktur-organisasi.dto';
import { UpdateStrukturOrganisasiDto } from './dto/update-struktur-organisasi.dto';
import { StrukturOrganisasiService } from './struktur-organisasi.service';
import { ValidateStrukturOrganisasiPipe } from './pipes/validate-struktur-organisasi.pipe';

@Controller('sekolah/:sekolah_uuid/struktur-organisasi')
@UseGuards(JwtSekolahAuthGuard)
export class StrukturOrganisasiController {
  constructor(
    private readonly strukturOrganisasiService: StrukturOrganisasiService,
  ) {}

  @Get()
  async findAll(
    @Param('sekolah_uuid') sekolah_uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.strukturOrganisasiService.findAll(
      sekolah_uuid, 
      search, 
      page ? parseInt(page, 10) : 1, 
      limit ? parseInt(limit, 10) : 10
    );
  }

  @Get('options')
  async getOptions(@Param('sekolah_uuid') sekolah_uuid: string) {
    const data = await this.strukturOrganisasiService.getOptions(sekolah_uuid);
    return { data };
  }

  @Get(':id')
  async findOne(@Param('id', ValidateStrukturOrganisasiPipe) item: any) {
    return { data: item };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createDto: CreateStrukturOrganisasiDto,
  ) {
    const data = await this.strukturOrganisasiService.create(
      sekolah_id,
      createDto,
    );
    return { data, message: 'Berhasil membuat data struktur organisasi' };
  }

  @Put(':id')
  async update(
    @Param('id', ValidateStrukturOrganisasiPipe) item: any,
    @Body() updateDto: UpdateStrukturOrganisasiDto,
  ) {
    const data = await this.strukturOrganisasiService.update(item, updateDto);
    return { data, message: 'Berhasil memperbarui data struktur organisasi' };
  }

  @Delete(':id')
  async remove(
    @Param('id', ValidateStrukturOrganisasiPipe) item: any,
  ) {
    await this.strukturOrganisasiService.remove(item);
    return { message: 'Berhasil menghapus data struktur organisasi' };
  }
}
