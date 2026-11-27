import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import { AdministratorRingkasanService } from './administrator-ringkasan.service';
import { FindRingkasanDto } from './dto/find-ringkasan.dto';

@Controller('administrator/ringkasan')
@UseGuards(JwtAdminAuthGuard)
export class AdministratorRingkasanController {
  constructor(private readonly ringkasan: AdministratorRingkasanService) {}

  @Get()
  get(@Query() query: FindRingkasanDto) {
    return this.ringkasan.get(query);
  }
}
