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
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateHariLiburDto } from './dto/create-hari-libur.dto';
import { UpdateHariLiburDto } from './dto/update-hari-libur.dto';
import { HariLiburEntity } from './entities/hari-libur.entity';
import { HariLiburService } from './hari-libur.service';
import { FindHariLiburPipe } from './pipes/hari-libur-find.pipe';

@Controller('sekolah/:sekolah_uuid/hari-libur')
@UseGuards(JwtSekolahAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class HariLiburController {
  constructor(private readonly hariLiburService: HariLiburService) {}

  // @Get('dropdown')
  // async findAllForDropdown(
  //   @CurrentSekolah('id') sekolah_id: number,
  // ): Promise<{ data: HariLiburEntity[] }> {
  //   return this.hariLiburService.findAllForDropdown(sekolah_id);
  // }

  @Get()
  async findAll(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{ data: { list: HariLiburEntity[]; total: number } }> {
    const feed = await this.hariLiburService.findAll(
      sekolah_id,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );

    return feed;
  }

  @Get(':id')
  async findOne(@Param('id', FindHariLiburPipe) rec: HariLiburEntity) {
    return { data: rec };
  }

  @Post()
  async create(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() createHariLiburDto: CreateHariLiburDto,
  ): Promise<{ data: HariLiburEntity }> {
    const result = await this.hariLiburService.create(
      sekolah_id,
      createHariLiburDto,
    );
    return { data: result };
  }

  @Put(':id')
  async update(
    @Param('id', FindHariLiburPipe) rec: HariLiburEntity,
    @Body() updateHariLiburDto: UpdateHariLiburDto,
  ): Promise<{ data: HariLiburEntity }> {
    const result = await this.hariLiburService.update(rec, updateHariLiburDto);
    return { data: result };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', FindHariLiburPipe) rec: HariLiburEntity,
  ): Promise<void> {
    return this.hariLiburService.remove(rec);
  }
}
