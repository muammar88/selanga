import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { PpdbService } from './ppdb.service';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
// import { CreatePpdbDto } from './dto/create-ppdb.dto';
// import { UpdatePpdbDto } from './dto/update-ppdb.dto';

@Controller('sekolah/:uuid/ppdb')
@UseGuards(JwtSekolahAuthGuard)
export class PpdbController {
  constructor(private readonly ppdbService: PpdbService) {}

  // @Post()
  // create(@Body() createPpdbDto: CreatePpdbDto) {
  //   return this.ppdbService.create(createPpdbDto);
  // }

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ppdbService.findAll(
      uuid,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.ppdbService.findOne(+id);
  // }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updatePpdbDto: UpdatePpdbDto) {
  //   return this.ppdbService.update(+id, updatePpdbDto);
  // }

  @Delete(':id')
  remove(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.ppdbService.remove(uuid, id);
  }
}
