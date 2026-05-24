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
import { CreateEkstrakulikulerDto } from './dto/create-ekstrakulikuler.dto';
import { UpdateEkstrakulikulerDto } from './dto/update-ekstrakulikuler.dto';
import { EkstrakulikulerService } from './ekstrakulikuler.service';
import { ValidateEkstrakulikulerPipe } from './pipes/validate-ekstrakulikuler.pipe';

@Controller('sekolah/:sekolah_uuid/ekstrakurikuler')
@UseGuards(JwtSekolahAuthGuard)
export class EkstrakulikulerController {
  constructor(
    private readonly ekstrakulikulerService: EkstrakulikulerService,
  ) {}

  @Get()
  async findAll(
    @Param('sekolah_uuid') sekolah_uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.ekstrakulikulerService.findAll(sekolah_uuid, search, page, limit);
  }

  @Get('options')
  async getOptions(@Param('sekolah_uuid') sekolah_uuid: string) {
    const data = await this.ekstrakulikulerService.getOptions(sekolah_uuid);
    return { data };
  }

  @Get(':id')
  async findOne(@Param('id', ValidateEkstrakulikulerPipe) item: any) {
    return { data: item };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createDto: CreateEkstrakulikulerDto,
  ) {
    const data = await this.ekstrakulikulerService.create(
      sekolah_id,
      createDto,
    );
    return { data, message: 'Berhasil membuat data ekstrakurikuler' };
  }

  @Put(':id')
  async update(
    @Param('id', ValidateEkstrakulikulerPipe) item: any,
    @Body() updateDto: UpdateEkstrakulikulerDto,
  ) {
    const data = await this.ekstrakulikulerService.update(item, updateDto);
    return { data, message: 'Berhasil memperbarui data ekstrakurikuler' };
  }

  @Delete(':id')
  async remove(
    @Param('id', ValidateEkstrakulikulerPipe) item: any,
  ) {
    await this.ekstrakulikulerService.remove(item);
    return { message: 'Berhasil menghapus data ekstrakurikuler' };
  }
}
