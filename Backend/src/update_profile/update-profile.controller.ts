import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Put,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { JwtAdminAuthGuard } from 'src/administrator/common/guards/jwt-auth.guard';
import { JwtSekolahAuthGuard, SekolahTenantGuard } from 'src/sekolah/common/guards/jwt-auth.guard';
import { JWTPegawaiAuthGuard } from 'src/sekolah/common/guards/jwt-pegawai-auth.guard';
import { AuthPegawaiService } from 'src/sekolah/auth_pegawai/auth_pegawai.service';
import { CurrentSekolah } from './common/decorators/current-sekolah-update-profile.decorator';
import { UpdateProfileSekolahDto } from './dto/update-profile-admin-sekolah.dto';
import { UpdateProfileAdminDto } from './dto/update-profile-admin.dto';
import { UpdateProfilePegawaiDto } from './dto/update-profile-pegawai.dto';
import { UpdateProfileService } from './update-profile.service';
import { AdminSessionService } from 'src/administrator/auth/admin-session.service';
import { AdminSessionAccess } from 'src/administrator/common/admin-access.decorator';

@Controller()
@AdminSessionAccess()
@UseInterceptors(ClassSerializerInterceptor)
export class UpdateProfileController {
  constructor(
    private readonly updateProfileService: UpdateProfileService,
    private readonly authPegawaiService: AuthPegawaiService,
    private readonly adminSessions: AdminSessionService,
  ) {}

  // ─────────────────────────────────────────
  // ADMIN SYSTEM ROUTES (Tanpa UUID Sekolah)
  // ─────────────────────────────────────────

  @UseGuards(JwtAdminAuthGuard)
  @Get('update-profile/admin/me')
  async getMeAdmin(@Req() req: Request) {
    const { id } = (req as any).user;
    return this.updateProfileService.getMeAdmin(id);
  }

  @UseGuards(JwtAdminAuthGuard)
  @Put('update-profile/admin')
  async updateAdmin(
    @Req() req: Request,
    @Body() dto: UpdateProfileAdminDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { id, mfaVerified } = (req as any).user;
    const result = await this.updateProfileService.updateAdmin(id, dto, {
      mfaVerified: Boolean(mfaVerified),
    });
    this.adminSessions.setSessionCookies(res, result);

    return { message: result.message, data: result.data };
  }

  // ─────────────────────────────────────────
  // SEKOLAH & PEGAWAI ROUTES (Dengan UUID Sekolah)
  // ─────────────────────────────────────────

  @UseGuards(JwtSekolahAuthGuard)
  @Get('sekolah/:sekolah_uuid/update-profile/sekolah/me')
  async getMeSekolah(@Req() req: Request) {
    const { id, role } = (req as any).user;
    const data = await this.updateProfileService.getMeSekolahOrPegawai(
      id,
      role,
    );
    return { data };
  }

  @UseGuards(JwtSekolahAuthGuard)
  @Put('sekolah/:sekolah_uuid/update-profile/sekolah')
  async updateSekolah(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Req() req: Request,
    @Body() dto: UpdateProfileSekolahDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { id, uuid, role, name } = (req as any).user;
    const result = await this.updateProfileService.updateSekolah(
      sekolah_id,
      id,
      dto,
      {
        uuid,
        role,
        name,
      },
    );

    res.cookie('token-sekolah', result.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    res.cookie('token-sekolah-refresh', result.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return { message: result.message, data: result.data };
  }

  @UseGuards(JwtSekolahAuthGuard)
  @Put('sekolah/:sekolah_uuid/update-profile/pegawai')
  async updatePegawai(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Req() req: Request,
    @Body() dto: UpdateProfilePegawaiDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.savePegawai(sekolah_id, req, dto, res, 'token-sekolah');
  }

  @UseGuards(JWTPegawaiAuthGuard, SekolahTenantGuard)
  @Put('pegawai/:uuid/profil')
  async updateEmployeeProfile(
    @CurrentSekolah('sekolah_id') sekolahId: number,
    @Req() req: Request,
    @Body() dto: UpdateProfilePegawaiDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const domain = await this.authPegawaiService.getCookieDomain(req.params['uuid'] as string);
    return this.savePegawai(sekolahId, req, dto, res, 'token-pegawai', domain);
  }

  private async savePegawai(
    sekolah_id: number,
    req: Request,
    dto: UpdateProfilePegawaiDto,
    res: Response,
    cookieName: 'token-sekolah' | 'token-pegawai',
    domain?: string,
  ) {
    const { id, uuid, role } = (req as any).user;
    const result = await this.updateProfileService.updatePegawai(
      sekolah_id,
      id,
      dto,
      {
        uuid,
        role,
      },
    );

    if (cookieName === 'token-pegawai') {
      res.clearCookie(cookieName, { path: '/' });
      res.clearCookie(`${cookieName}-refresh`, { path: '/' });
    }

    res.cookie(cookieName, result.access_token, {
      domain,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    res.cookie(`${cookieName}-refresh`, result.refresh_token, {
      domain,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return { message: result.message, data: result.data };
  }
}
