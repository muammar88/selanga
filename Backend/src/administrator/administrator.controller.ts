import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AdministratorService } from './administrator.service';
import { JwtAdminAuthGuard } from './common/guards/jwt-auth.guard';
import { AdminSessionAccess } from './common/admin-access.decorator';

@Controller('administrator')
@AdminSessionAccess()
export class AdministratorController {
  constructor(private administratorService: AdministratorService) {}

  @Get('')
  @UseGuards(JwtAdminAuthGuard)
  async index(@Req() req: Request & { user: { id: number } }) {
    return await this.administratorService.index(req.user.id);
  }
}
