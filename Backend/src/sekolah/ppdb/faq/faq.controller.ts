import { Controller, Get, Post, Body, Put, Param, Delete, UseGuards } from '@nestjs/common';
import { PpdbFaqService } from './faq.service';
import { CreateFaqDto } from './dto/create-faq.dto';
import { UpdateFaqDto } from './dto/update-faq.dto';
import { JwtSekolahAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('sekolah/:uuid/ppdb/faq')
@UseGuards(JwtSekolahAuthGuard)
export class PpdbFaqController {
  constructor(private readonly ppdbFaqService: PpdbFaqService) {}

  @Get()
  async findAll(@Param('uuid') uuid: string) {
    const data = await this.ppdbFaqService.findAll(uuid);
    return { success: true, data };
  }

  @Post()
  async create(@Param('uuid') uuid: string, @Body() createFaqDto: CreateFaqDto) {
    return this.ppdbFaqService.create(uuid, createFaqDto);
  }

  @Put(':id')
  async update(
    @Param('uuid') uuid: string,
    @Param('id') id: string,
    @Body() updateFaqDto: UpdateFaqDto,
  ) {
    return this.ppdbFaqService.update(uuid, +id, updateFaqDto);
  }

  @Delete(':id')
  async remove(@Param('uuid') uuid: string, @Param('id') id: string) {
    return this.ppdbFaqService.remove(uuid, +id);
  }
}
