import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
  Query,
  Put,
  Patch,
} from '@nestjs/common';
import { PpdbService } from './ppdb.service';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateDto } from './dto/create.dto';
import { CreatePipe } from './pipes/create.pipe';
import { UpdateDto } from './dto/update.dto';
import { UpdatePipe } from './pipes/update.pipe';
import { FindIdPipe } from './pipes/find-id.pipe';

@Controller('sekolah/:uuid/ppdb')
@UseGuards(JwtSekolahAuthGuard)
export class PpdbController {
  constructor(private readonly ppdbService: PpdbService) {}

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

  @Get(':id')
  findOne(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.ppdbService.findOne(uuid, +id);
  }

  @Post()
  async create(
    @Param('uuid') uuid: string,
    @Body(CreatePipe) createDto: CreateDto,
  ) {
    return await this.ppdbService.create(uuid, createDto);
  }

  @Put(':id')
  async update(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
    @Body(UpdatePipe) updateDto: UpdateDto,
  ) {
    return await this.ppdbService.update(id, uuid, updateDto);
  }

  @Patch(':id/activate')
  async activate(
    @Param('uuid') uuid: string,
    @Param('id', FindIdPipe) id: number,
  ) {
    return await this.ppdbService.activate(uuid, id);
  }

  @Delete(':id')
  remove(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.ppdbService.remove(uuid, id);
  }
}
