import { Controller, Get, Param, Query } from '@nestjs/common';
import { AgendaService } from './agenda.service';

@Controller('public/agenda/:uuid')
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  @Get()
  async findList(
    @Param('uuid') uuid: string,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search?: string,
    @Query('filter') filter?: string,
  ) {
    return this.agendaService.findList(uuid, Number(page), Number(limit), search, filter);
  }
}
