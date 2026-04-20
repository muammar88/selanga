import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateMataPelajaranDto } from './dto/create-mata-pelajaran.dto';
import { UpdateMataPelajaranDto } from './dto/update-mata-pelajaran.dto';
import { MataPelajaranService } from './mata_pelajaran.service';

@Controller('sekolah/:uuid/mata-pelajaran')
@UseGuards(JwtSekolahAuthGuard)
export class MataPelajaranController {
  constructor(private readonly mataPelajaranService: MataPelajaranService) {}

  @Post()
  async create(
    @Param('uuid') uuid: string,
    @Body() createDto: CreateMataPelajaranDto,
  ): Promise<{ data: any }> {
    const result = await this.mataPelajaranService.create(uuid, createDto);
    return { data: result };
  }

  @Get()
  async findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.mataPelajaranService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('options')
  async getOptions(@Param('uuid') uuid: string): Promise<{ data: any }> {
    const result = await this.mataPelajaranService.getOptions(uuid);
    return { data: result };
  }

  @Get(':id')
  async findOne(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ data: any }> {
    const result = await this.mataPelajaranService.findOne(uuid, id);
    return { data: result };
  }

  @Put(':id')
  async update(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateMataPelajaranDto,
  ): Promise<{ data: any }> {
    const result = await this.mataPelajaranService.update(uuid, id, updateDto);
    return { data: result };
  }

  @Delete(':id')
  async remove(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.mataPelajaranService.remove(uuid, id);
  }
}
