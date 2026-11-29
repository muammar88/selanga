import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { AdministratorRingkasanService } from './administrator-ringkasan.service';
import { FindRingkasanDto } from './dto/find-ringkasan.dto';
import { AdminTabAccess } from '../common/admin-access.decorator';

@Controller('administrator/ringkasan')
@UseGuards(JwtAdminAuthGuard)
@AdminTabAccess('ringkasan')
export class AdministratorRingkasanController {
  constructor(private readonly ringkasan: AdministratorRingkasanService) {}

  @Get()
  get(@Query() query: FindRingkasanDto) {
    return this.ringkasan.get(query);
  }
}
