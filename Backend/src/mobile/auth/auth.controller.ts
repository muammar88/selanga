import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtMobileAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthService } from './auth.service';
import { AuthDto, LogoutDto, RefreshTokenDto } from './dto/auth.dto';

interface MobileRequestUser {
  id: number;
}

@ApiTags('Mobile Auth')
@ApiParam({ name: 'uuid', description: 'UUID Sekolah', type: String })
@Controller('mobile/:uuid/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @ApiOperation({ summary: 'Login Pegawai via Mobile' })
  @ApiBody({ type: AuthDto })
  @Post('login')
  @UseGuards(ThrottlerGuard)
  login(@Req() req: Request, @Body() dto: AuthDto) {
    return this.authService.login(this.readSchoolUuid(req), dto);
  }

  @ApiOperation({ summary: 'Rotasi refresh token sesi mobile' })
  @ApiBody({ type: RefreshTokenDto })
  @Post('refresh')
  @UseGuards(ThrottlerGuard)
  refresh(@Req() req: Request, @Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(
      this.readSchoolUuid(req),
      dto.refresh_token,
    );
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout dan cabut sesi mobile' })
  @ApiBody({ type: LogoutDto })
  @UseGuards(JwtMobileAuthGuard)
  @Post('logout')
  logout(@Req() req: Request, @Body() dto: LogoutDto) {
    const user = (req as Request & { user?: MobileRequestUser }).user;
    if (!user) throw new UnauthorizedException('Sesi tidak valid');
    return this.authService.logout(
      this.readSchoolUuid(req),
      user.id,
      dto.refresh_token,
    );
  }

  private readSchoolUuid(req: Request): string {
    const uuid = req.params['uuid'];
    if (typeof uuid !== 'string' || uuid.trim().length === 0) {
      throw new BadRequestException('UUID sekolah tidak valid');
    }
    return uuid;
  }
}
