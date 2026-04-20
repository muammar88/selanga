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

@Controller('sekolah/:uuid/orang-tua-wali')
@UseGuards(JwtSekolahAuthGuard)
export class OrangTuaWaliController {
  constructor(private readonly orangTuaWaliService: OrangTuaWaliService) {}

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

  @Delete(':id')
  async remove(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return await this.orangTuaWaliService.remove(uuid, +id);
  }
}
