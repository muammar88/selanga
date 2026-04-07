import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
  ParseIntPipe,
  Put,
} from '@nestjs/common';
import { MataPelajaranService } from './mata_pelajaran.service';
import { CreateMataPelajaranDto } from './dto/create-mata-pelajaran.dto';
import { UpdateMataPelajaranDto } from './dto/update-mata-pelajaran.dto';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('sekolah/:uuid/mata-pelajaran')
@UseGuards(JwtSekolahAuthGuard)
export class MataPelajaranController {
  constructor(private readonly mataPelajaranService: MataPelajaranService) {}

  @Post()
  create(
    @Param('uuid') uuid: string,
    @Body() createDto: CreateMataPelajaranDto,
  ) {
    return this.mataPelajaranService.create(uuid, createDto);
  }

  @Get()
  findAll(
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

  @Get(':id')
  findOne(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.mataPelajaranService.findOne(uuid, id);
  }

  @Put(':id')
  update(
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateMataPelajaranDto,
  ) {
    return this.mataPelajaranService.update(uuid, id, updateDto);
  }

  @Delete(':id')
  remove(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.mataPelajaranService.remove(uuid, id);
  }
}
