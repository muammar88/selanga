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
    @Param('uuid') uuid: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAgendaDto: UpdateAgendaDto,
  ) {
    return this.agendaSekolahService.update(id, updateAgendaDto);
  }

  @Delete(':id')
  remove(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.agendaSekolahService.remove(id);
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
  disable(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.agendaSekolahService.disable(id);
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
  activate(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.agendaSekolahService.activate(id);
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
  end(@Param('uuid') uuid: string, @Param('id', ParseIntPipe) id: number) {
    return this.agendaSekolahService.end(id);
  }

  @Get('tags')
  getTags(@Param('uuid') uuid: string) {
    return this.agendaSekolahService.getTags(uuid);
  }
}
