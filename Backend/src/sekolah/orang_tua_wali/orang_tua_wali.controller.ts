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
} from '@nestjs/common';
import { OrangTuaWaliService } from './orang_tua_wali.service';
// import { CreateOrangTuaDto } from './dto/create-orang_tua.dto';
// import { UpdateOrangTuaDto } from './dto/update-orang_tua.dto';

@Controller('sekolah/:uuid/orang-tua-wali')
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

  // @Post()
  // create(@Body() createOrangTuaDto: CreateOrangTuaDto) {
  //   return this.orangTuaService.create(createOrangTuaDto);
  // }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.orangTuaService.findOne(+id);
  // }

  // @Patch(':id')
  // update(
  //   @Param('id') id: string,
  //   @Body() updateOrangTuaDto: UpdateOrangTuaDto,
  // ) {
  //   return this.orangTuaService.update(+id, updateOrangTuaDto);
  // }

  @Delete(':id')
  async remove(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return await this.orangTuaWaliService.remove(uuid, +id);
  }
}
