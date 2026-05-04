import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateDto } from './dto/create.dto';
import { UpdateDto } from './dto/update.dto';
import { CreatePipe } from './pipes/create.pipe';
import { FindIdPipe } from './pipes/find-id.pipe';
import { UpdatePipe } from './pipes/update.pipe';
import { PpdbService } from './ppdb.service';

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
  @LogActivity({
    description: (req, res) => {
      const name = res?.data?.name ?? res?.name ?? `ID: ${req.params?.id}`;
      return `Periode PPDB "${name}" diaktifkan`;
    },
    module: 'ppdb',
    action: 'activate',
  })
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
