import { Controller, Get } from '@nestjs/common';
import { AdministratorService } from './administrator.service';
// import { AuthDto } from './dto/auth.dto';

@Controller('administrator')
export class administratorController {
  constructor(private administratorService: AdministratorService) {}

  @Get('')
  async index() {
    return this.administratorService.index();
  }

  // @Post('refresh')
  // async refresh(@Body('refresh_token') refreshToken: string) {
  //   return this.authService.refreshToken(refreshToken);
  // }
}
