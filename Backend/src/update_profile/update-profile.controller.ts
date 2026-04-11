import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Put,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAdminAuthGuard } from 'src/administrator/common/guards/jwt-auth.guard';
import { JwtSekolahAuthGuard } from 'src/sekolah/common/guards/jwt-auth.guard';
import { CurrentSekolah } from './common/decorators/current-sekolah-update-profile.decorator';
import { UpdateProfileSekolahDto } from './dto/update-profile-admin-sekolah.dto';
import { UpdateProfileAdminDto } from './dto/update-profile-admin.dto';
import { UpdateProfilePegawaiDto } from './dto/update-profile-pegawai.dto';
import { UpdateProfileService } from './update-profile.service';

@Controller()
@UseInterceptors(ClassSerializerInterceptor)
export class UpdateProfileController {
  constructor(private readonly updateProfileService: UpdateProfileService) {}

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
  async updateAdmin(@Req() req: Request, @Body() dto: UpdateProfileAdminDto) {
    const { id } = (req as any).user;
    return this.updateProfileService.updateAdmin(id, dto);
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
  ) {
    const { id, uuid, role, name } = (req as any).user;
    return this.updateProfileService.updateSekolah(sekolah_id, id, dto, {
      uuid,
      role,
      name,
    });
  }

  @UseGuards(JwtSekolahAuthGuard)
  @Put('sekolah/:sekolah_uuid/update-profile/pegawai')
  async updatePegawai(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Req() req: Request,
    @Body() dto: UpdateProfilePegawaiDto,
  ) {
    const { id, uuid, role } = (req as any).user;
    return this.updateProfileService.updatePegawai(sekolah_id, id, dto, {
      uuid,
      role,
    });
  }
}
