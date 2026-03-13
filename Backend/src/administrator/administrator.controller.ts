import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdministratorService } from './administrator.service';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Controller('administrator')
export class AdministratorController {
  constructor(private administratorService: AdministratorService) {}

  @Get('')
  @UseGuards(JwtAuthGuard)
  async index() {
    return await this.administratorService.index();
  }
}
