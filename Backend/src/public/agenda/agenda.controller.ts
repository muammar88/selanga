import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AgendaService } from './agenda.service';
import { PublicAgendaQueryDto } from '../common/public-list-query.dto';

@Controller('public/agenda/:uuid')
@UseGuards(ThrottlerGuard)
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  @Get()
  async findList(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query() query: PublicAgendaQueryDto,
  ) {
    return this.agendaService.findList(
      uuid,
      query.page,
      query.limit,
      query.search,
      query.filter,
    );
  }
}
