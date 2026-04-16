import { Controller, Get, Query } from '@nestjs/common';
//
import { AppService } from './app.service';
import { PrismaService } from 'src/prisma/prisma.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
  ) {}
  
  @Get('site/check-domain')
  async checkDomain(@Query('domain') domain: string) {
    return this.appService.checkDomain(domain);
  }
  
}
