import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppService } from './app.service';

@Controller()
@UseGuards(ThrottlerGuard)
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('site/check-domain')
  async checkDomain(@Query('domain') domain: string) {
    return this.appService.checkDomain(domain);
  }
}
