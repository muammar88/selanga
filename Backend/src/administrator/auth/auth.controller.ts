import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  ADMIN_CHALLENGE_COOKIE,
  AdminSessionService,
} from './admin-session.service';
import { AuthService } from './auth.service';
import { AuthDto } from './dto/auth.dto';
import {
  EnableTwoFactorDto,
  ReauthenticateTwoFactorDto,
  SetupTwoFactorDto,
  VerifyTwoFactorDto,
} from './dto/verify-2fa.dto';
import { AdminMfaService } from './mfa.service';
import { AdminSessionAccess } from '../common/admin-access.decorator';

type AdminRequest = Request & {
  user: {
    id: number;
    mfaVerified: boolean;
  };
};

@Controller('auth')
@AdminSessionAccess()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessions: AdminSessionService,
    private readonly mfa: AdminMfaService,
  ) {}

  @Post('login')
  @UseGuards(ThrottlerGuard)
  async login(
    @Body() dto: AuthDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);
    this.sessions.clearSessionCookies(res);

    if (result.kind === 'two_factor_required') {
      res.cookie(
        ADMIN_CHALLENGE_COOKIE,
        result.challenge,
        this.sessions.cookieOptions('challenge'),
      );
      return {
        message: 'Verifikasi 2FA diperlukan',
        data: {
          status: 'two_factor_required',
          expiresAt: result.expiresAt,
        },
      };
    }

    this.sessions.setSessionCookies(res, result.tokens);
    return {
      message: 'Login berhasil',
      data: { status: 'authenticated', user: result.data },
    };
  }

  @Post('2fa/verify')
  @UseGuards(ThrottlerGuard)
  async verifyTwoFactor(
    @Body() dto: VerifyTwoFactorDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const challenge = req.cookies?.[ADMIN_CHALLENGE_COOKIE] as
      | string
      | undefined;
    const result = await this.authService.verifyTwoFactor(
      challenge ?? '',
      dto,
    );
    this.sessions.setSessionCookies(res, result.tokens);
    return {
      message: 'Verifikasi 2FA berhasil',
      data: { status: 'authenticated', user: result.data },
    };
  }

  @Post('2fa/challenge/cancel')
  async cancelTwoFactor(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const challenge = req.cookies?.[ADMIN_CHALLENGE_COOKIE] as
      | string
      | undefined;
    await this.authService.cancelTwoFactor(challenge ?? '');
    this.sessions.clearChallengeCookie(res);
    return { message: 'Verifikasi 2FA dibatalkan' };
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.['token-admin-refresh'] as
      | string
      | undefined;
    const result = await this.authService.refreshToken(refreshToken ?? '');
    this.sessions.setSessionCookies(res, result.tokens);
    return {
      message: 'Sesi diperbarui',
      data: { status: 'authenticated', user: result.data },
    };
  }

  @Post('logout')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.auditLogout(
      req.cookies?.['token-admin-refresh'] as string | undefined,
    );
    this.sessions.clearSessionCookies(res);
    return { message: 'Logout berhasil' };
  }

  @Get('2fa/status')
  @UseGuards(JwtAdminAuthGuard)
  status(@Req() req: AdminRequest) {
    return this.mfa.status(req.user.id);
  }

  @Post('2fa/setup')
  @UseGuards(JwtAdminAuthGuard, ThrottlerGuard)
  async setup(
    @Body() dto: SetupTwoFactorDto,
    @Req() req: AdminRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.setHeader('Cache-Control', 'no-store');
    return this.mfa.setup(req.user.id, dto.password);
  }

  @Post('2fa/enable')
  @UseGuards(JwtAdminAuthGuard, ThrottlerGuard)
  async enable(
    @Body() dto: EnableTwoFactorDto,
    @Req() req: AdminRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.setHeader('Cache-Control', 'no-store');
    const result = await this.mfa.enable(
      req.user.id,
      dto.setupId,
      dto.totp,
    );
    const tokens = await this.sessions.issue(result.sessionIdentity, {
      mfaVerified: true,
      authMethod: 'password_totp',
    });
    this.sessions.setSessionCookies(res, tokens);
    return {
      message: '2FA berhasil diaktifkan',
      data: result.data,
    };
  }

  @Post('2fa/recovery/regenerate')
  @UseGuards(JwtAdminAuthGuard, ThrottlerGuard)
  async regenerateRecovery(
    @Body() dto: ReauthenticateTwoFactorDto,
    @Req() req: AdminRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.setHeader('Cache-Control', 'no-store');
    const result = await this.mfa.regenerateRecovery(
      req.user.id,
      dto.password,
      dto.factorType,
      dto.code,
    );
    const tokens = await this.sessions.issue(result.sessionIdentity, {
      mfaVerified: true,
      authMethod:
        dto.factorType === 'recovery'
          ? 'password_recovery'
          : 'password_totp',
    });
    this.sessions.setSessionCookies(res, tokens);
    return {
      message: 'Kode pemulihan berhasil dibuat ulang',
      data: result.data,
    };
  }

  @Post('2fa/disable')
  @UseGuards(JwtAdminAuthGuard, ThrottlerGuard)
  async disable(
    @Body() dto: ReauthenticateTwoFactorDto,
    @Req() req: AdminRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.mfa.disable(
      req.user.id,
      dto.password,
      dto.factorType,
      dto.code,
    );
    const tokens = await this.sessions.issue(result.sessionIdentity, {
      mfaVerified: false,
      authMethod: 'password',
    });
    this.sessions.setSessionCookies(res, tokens);
    return {
      message: '2FA dinonaktifkan',
      data: result.data,
    };
  }
}
