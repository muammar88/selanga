import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { LogActivity } from '../common/decorators/log-activity.decorator';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { AgendaSekolahService } from './agenda_sekolah.service';
import { CreateAgendaDto } from './dto/create-agenda.dto';
import { UpdateAgendaDto } from './dto/update-agenda.dto';

@Controller('sekolah/:uuid/agenda')
@UseGuards(JwtSekolahAuthGuard)
export class AgendaSekolahController {
  constructor(private readonly agendaSekolahService: AgendaSekolahService) {}

  @Get()
  findAll(
    @Param('uuid') uuid: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.agendaSekolahService.findAll(uuid, search, page, limit);
  }

  @Post()
  create(
    @Param('uuid') uuid: string,
    @Body() createAgendaDto: CreateAgendaDto,
  ) {
    return this.agendaSekolahService.create(uuid, createAgendaDto);
  }

  @Patch(':id')
  update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAgendaDto: UpdateAgendaDto,
  ) {
    return this.agendaSekolahService.update(id, sekolah_id, updateAgendaDto);
  }

  @Delete(':id')
  remove(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.agendaSekolahService.remove(id, sekolah_id);
  }

  @Patch(':id/disable')
  @LogActivity({
    description: (req, res) => {
      const name =
        res?.data?.title ?? res?.data?.name ?? `ID: ${req.params?.id}`;
      return `Agenda "${name}" dinonaktifkan`;
    },
    module: 'agenda_sekolah',
    action: 'disable',
  })
  disable(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.agendaSekolahService.disable(id, sekolah_id);
  }

  @Patch(':id/activate')
  @LogActivity({
    description: (req, res) => {
      const name =
        res?.data?.title ?? res?.data?.name ?? `ID: ${req.params?.id}`;
      return `Agenda "${name}" diaktifkan kembali`;
    },
    module: 'agenda_sekolah',
    action: 'activate',
  })
  activate(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.agendaSekolahService.activate(id, sekolah_id);
  }

  @Patch(':id/end')
  @LogActivity({
    description: (req, res) => {
      const name =
        res?.data?.title ?? res?.data?.name ?? `ID: ${req.params?.id}`;
      return `Agenda "${name}" ditandai selesai/berakhir`;
    },
    module: 'agenda_sekolah',
    action: 'end',
  })
  end(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.agendaSekolahService.end(id, sekolah_id);
  }

  @Get('tags')
  getTags(@Param('uuid') uuid: string) {
    return this.agendaSekolahService.getTags(uuid);
  }
}
