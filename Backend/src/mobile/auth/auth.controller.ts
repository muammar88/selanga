import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { AuthDto } from './dto/auth.dto';

@ApiTags('Mobile Auth')
@ApiParam({ name: 'uuid', description: 'UUID Sekolah', type: String })
@Controller('mobile/:uuid/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @ApiOperation({ summary: 'Login Pegawai via Mobile' })
  @ApiBody({ type: AuthDto })
  @Post('login')
  async login(@Req() req: Request, @Body() dto: AuthDto) {
    const uuid = req.params['uuid'] as string;
    if (!uuid) {
      throw new BadRequestException('UUID sekolah tidak valid');
    }
    return this.authService.login(uuid, dto);
  }

  @ApiOperation({ summary: 'Refresh Token for Mobile' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { refresh_token: { type: 'string' } },
    },
  })
  @Post('refresh')
  async refresh(@Body('refresh_token') refreshToken: string) {
    return this.authService.refreshToken(refreshToken);
  }
}
