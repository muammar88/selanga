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
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import {
  JwtSekolahAuthGuard,
  SekolahTenantGuard,
} from '../common/guards/jwt-auth.guard';
import { DaftarKelasService } from './daftar_kelas.service';
import { CreateDaftarKelasDto } from './dto/create-daftar-kelas.dto';
import { UpdateDaftarKelasDto } from './dto/update-daftar-kelas.dto';
import { DaftarKelasEntity } from './entities/daftar-kelas.entity';
import { FindDaftarKelasPipe } from './pipes/daftar-kelas-find.pipe';

@Controller('sekolah/:sekolah_uuid/daftar-kelas')
@UseGuards(JwtSekolahAuthGuard, SekolahTenantGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class DaftarKelasController {
  constructor(private readonly daftarKelasService: DaftarKelasService) {}

  @Get()
  async findAll(
    @Param('sekolah_uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: DaftarKelasEntity[]; total: number } }> {
    const feed = await this.daftarKelasService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get('options')
  async getOptions(
    @Param('sekolah_uuid') uuid: string,
  ): Promise<{ data: any }> {
    const result = await this.daftarKelasService.getOptions(uuid);
    return { data: result };
  }

  @Get(':id')
  async findOne(
    @Param('id', FindDaftarKelasPipe) item: DaftarKelasEntity,
  ): Promise<{ data: DaftarKelasEntity }> {
    return { data: item };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createDaftarKelasDto: CreateDaftarKelasDto,
  ): Promise<{ data: DaftarKelasEntity }> {
    const result = await this.daftarKelasService.create(
      sekolah_id,
      createDaftarKelasDto,
    );
    return { data: result };
  }

  @Put(':id')
  async update(
    @Param('id', FindDaftarKelasPipe) item: DaftarKelasEntity,
    @Body() updateDaftarKelasDto: UpdateDaftarKelasDto,
  ): Promise<{ data: DaftarKelasEntity }> {
    const result = await this.daftarKelasService.update(
      item,
      updateDaftarKelasDto,
    );
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindDaftarKelasPipe) item: DaftarKelasEntity,
  ): Promise<void> {
    return this.daftarKelasService.remove(item);
  }
}
