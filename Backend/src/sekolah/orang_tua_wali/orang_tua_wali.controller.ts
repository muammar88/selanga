import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { OrangTuaWaliService } from './orang_tua_wali.service';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateOrangTuaDto } from './dto/create-orang_tua.dto';
import { UpdateOrangTuaDto } from './dto/update-orang_tua.dto';

@Controller('sekolah/:uuid/orang-tua-wali')
@UseGuards(JwtSekolahAuthGuard)
export class OrangTuaWaliController {
  constructor(private readonly orangTuaWaliService: OrangTuaWaliService) {}

  @Get('options')
  async getOptions(@Param('uuid') uuid: string) {
    const result = await this.orangTuaWaliService.getOptions(uuid);
    return { data: result };
  }

  @Post()
  async create(
    @Param('uuid') uuid: string,
    @Body() createDto: CreateOrangTuaDto,
  ) {
    return await this.orangTuaWaliService.create(uuid, createDto);
  }

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.orangTuaWaliService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get(':id')
  async findOne(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return await this.orangTuaWaliService.findOne(uuid, id);
  }

  @Patch(':id')
  async update(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateOrangTuaDto,
  ) {
    return await this.orangTuaWaliService.update(uuid, id, updateDto);
  }

  @Delete(':id')
  async remove(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return await this.orangTuaWaliService.remove(uuid, +id);
  }
}
