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
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreatePermitDto } from './dto/create-permit.dto';
import { PermitService } from './permit.service';
import { FindPermitPipe } from './pipes/permit-find.pipe';

@Controller('sekolah/:uuid/permit')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class PermitController {
  constructor(private readonly permitService: PermitService) {}

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query() query: FindAllPagesDto,
  ): Promise<{ data: { list: any[]; total: number } }> {
    const { search, page, limit } = query;
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    return this.permitService.findAll(
      sekolah_id,
      search,
      !isNaN(parsedPage) && parsedPage > 0 ? parsedPage : 1,
      !isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10,
    );
  }

  @Get('get_data_pegawai')
  async findDataPegawaiPermit(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
  ) {
    return this.permitService.findDataPegawaiPermit(sekolah_id);
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createPermitDto: CreatePermitDto,
  ): Promise<{ data: any }> {
    const result = await this.permitService.create(sekolah_id, createPermitDto);
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', FindPermitPipe) permit: any): Promise<void> {
    return this.permitService.remove(permit.id);
  }
}
