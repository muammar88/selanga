import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AdminSessionService } from './admin-session.service';
import { AuthDto } from './dto/auth.dto';
import { VerifyTwoFactorDto } from './dto/verify-2fa.dto';
import { AdminMfaService } from './mfa.service';
import { UserService } from '../user/user.service';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
} from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  constructor(
    private readonly userService: UserService,
    private readonly prisma: PrismaService,
    private readonly sessions: AdminSessionService,
    private readonly mfa: AdminMfaService,
    private readonly audit: AuditLogService,
  ) {}

  async login(dto: AuthDto) {
    const user = await this.userService.findOneByUsername(dto.username.trim());
    if (user?.login_locked_until && user.login_locked_until > new Date()) {
      await this.safeAudit({
        scope: AuditScope.ADMINISTRATOR,
        actorType: AuditActorType.ADMINISTRATOR,
        actorId: user.id,
        actorName: user.fullname,
        outcome: AuditOutcome.FAILED,
        action: 'LOGIN_BLOCKED',
        module: 'Autentikasi Administrator',
        description: 'Login dibatasi sementara setelah percobaan gagal.',
      });
      throw new UnauthorizedException(
        'Login dibatasi sementara. Coba lagi nanti.',
      );
    }
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      if (user) {
        const failures = user.failed_login_attempts + 1;
        await this.prisma.admin.update({
          where: { id: user.id },
          data: {
            failed_login_attempts: failures,
            ...(failures >= 10
              ? { login_locked_until: new Date(Date.now() + 15 * 60 * 1000) }
              : {}),
          },
        });
      }
      await this.safeAudit({
        scope: AuditScope.ADMINISTRATOR,
        actorType: AuditActorType.UNKNOWN,
        outcome: AuditOutcome.FAILED,
        action: 'LOGIN_FAILED',
        module: 'Autentikasi Administrator',
        description: 'Percobaan login administrator gagal.',
      });
      throw new UnauthorizedException(
        'Proses authentikasi gagal dilakukan',
      );
    }
    if (!user.is_active) {
      await this.safeAudit({
        scope: AuditScope.ADMINISTRATOR,
        actorType: AuditActorType.ADMINISTRATOR,
        actorId: user.id,
        actorName: user.fullname,
        outcome: AuditOutcome.FAILED,
        action: 'LOGIN_INACTIVE',
        module: 'Autentikasi Administrator',
        description: 'Akun administrator nonaktif ditolak.',
      });
      throw new UnauthorizedException('Akun administrator tidak aktif');
    }
    if (user.failed_login_attempts > 0 || user.login_locked_until) {
      await this.prisma.admin.update({
        where: { id: user.id },
        data: { failed_login_attempts: 0, login_locked_until: null },
      });
    }

    if (user.two_factor_enabled_at) {
      const challenge = await this.mfa.createLoginChallenge(
        user.id,
        user.security_version,
      );
      await this.audit.write({
        scope: AuditScope.ADMINISTRATOR,
        actorType: AuditActorType.ADMINISTRATOR,
        actorId: user.id,
        actorName: user.fullname,
        outcome: AuditOutcome.SUCCESS,
        action: 'LOGIN_2FA_REQUIRED',
        module: 'Autentikasi Administrator',
        description: 'Password valid; verifikasi 2FA diperlukan.',
      });
      return {
        kind: 'two_factor_required' as const,
        challenge: challenge.challenge,
        expiresAt: challenge.expiresAt.toISOString(),
      };
    }

    const tokens = await this.sessions.issue(user, {
      mfaVerified: false,
      authMethod: 'password',
    });
    await this.safeAudit({
      scope: AuditScope.ADMINISTRATOR,
      actorType: AuditActorType.ADMINISTRATOR,
      actorId: user.id,
      actorName: user.fullname,
      outcome: AuditOutcome.SUCCESS,
      action: 'LOGIN_SUCCESS',
      module: 'Autentikasi Administrator',
      description: 'Login administrator berhasil.',
    });
    return {
      kind: 'authenticated' as const,
      tokens,
      data: await this.publicIdentity(user),
    };
  }

  async verifyTwoFactor(
    challenge: string,
    dto: VerifyTwoFactorDto,
  ) {
    const factor = this.resolveFactor(dto);
    const identity = await this.mfa.consumeLoginChallenge(
      challenge,
      factor.kind,
      factor.code,
    );
    const tokens = await this.sessions.issue(identity, {
      mfaVerified: true,
      authMethod: identity.authMethod as
        | 'password_totp'
        | 'password_recovery',
    });
    await this.safeAudit({
      scope: AuditScope.ADMINISTRATOR,
      actorType: AuditActorType.ADMINISTRATOR,
      actorId: identity.id,
      actorName: identity.fullname,
      outcome: AuditOutcome.SUCCESS,
      action: 'LOGIN_2FA_SUCCESS',
      module: 'Autentikasi Administrator',
      description: 'Verifikasi faktor kedua berhasil.',
    });
    return {
      kind: 'authenticated' as const,
      tokens,
      data: await this.publicIdentity(identity),
    };
  }

  async refreshToken(token: string) {
    const payload = await this.sessions.verifyRefresh(token);
    const admin = await this.prisma.admin.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        username: true,
        fullname: true,
        security_version: true,
        two_factor_enabled_at: true,
        is_active: true,
        system_role: true,
        group_id: true,
        adminGroup: {
          select: { id: true, name: true, allowed_tab_paths: true },
        },
      },
    });
    if (
      !admin ||
      !admin.is_active ||
      admin.security_version !== payload.ver ||
      (admin.two_factor_enabled_at && !payload.mfa)
    ) {
      throw new UnauthorizedException('Refresh sesi tidak valid');
    }

    const tokens = await this.sessions.issue(admin, {
      mfaVerified: Boolean(admin.two_factor_enabled_at && payload.mfa),
      authMethod: payload.auth_method,
    });
    return {
      kind: 'authenticated' as const,
      tokens,
      data: await this.publicIdentity(admin),
    };
  }

  async cancelTwoFactor(challenge: string) {
    await this.mfa.cancelChallenge(challenge);
    return { message: 'Verifikasi 2FA dibatalkan' };
  }

  async auditLogout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    try {
      const payload = await this.sessions.verifyRefresh(refreshToken);
      const admin = await this.prisma.admin.findUnique({
        where: { id: payload.sub },
        select: { id: true, fullname: true, security_version: true },
      });
      if (!admin || admin.security_version !== payload.ver) return;
      await this.safeAudit({
        scope: AuditScope.ADMINISTRATOR,
        actorType: AuditActorType.ADMINISTRATOR,
        actorId: admin.id,
        actorName: admin.fullname,
        outcome: AuditOutcome.SUCCESS,
        action: 'LOGOUT_SUCCESS',
        module: 'Autentikasi Administrator',
        description: 'Administrator logout dari sesi terverifikasi.',
      });
    } catch {
      // Logout tetap membersihkan cookie ketika sesi sudah kedaluwarsa.
    }
  }

  private resolveFactor(dto: VerifyTwoFactorDto) {
    const hasTotp = typeof dto.totp === 'string' && dto.totp.trim() !== '';
    const hasRecovery =
      typeof dto.recoveryCode === 'string' &&
      dto.recoveryCode.trim() !== '';
    if (hasTotp === hasRecovery) {
      throw new BadRequestException(
        'Kirim tepat satu kode authenticator atau kode pemulihan',
      );
    }
    return hasTotp
      ? { kind: 'totp' as const, code: dto.totp!.trim() }
      : { kind: 'recovery' as const, code: dto.recoveryCode!.trim() };
  }

  private async publicIdentity(admin: {
    id: number;
    username: string;
    fullname: string;
  }) {
    const current = await this.prisma.admin.findUnique({
      where: { id: admin.id },
      select: {
        id: true,
        username: true,
        fullname: true,
        system_role: true,
        is_active: true,
        adminGroup: {
          select: { id: true, name: true, allowed_tab_paths: true },
        },
      },
    });
    if (!current) throw new UnauthorizedException();
    return {
      id: current.id,
      username: current.username,
      fullname: current.fullname,
      role: 'administrator',
      systemRole: current.system_role,
      group: current.adminGroup,
      isActive: current.is_active,
      effectiveTabPaths:
        current.system_role === 'ADMINISTRATOR'
          ? null
          : (current.adminGroup?.allowed_tab_paths ?? []),
    };
  }

  private async safeAudit(input: Parameters<AuditLogService['write']>[0]) {
    try {
      await this.audit.write(input);
    } catch (error) {
      const safe = error as { code?: string; name?: string };
      this.logger.error(
        `Gagal menulis audit autentikasi: ${safe?.code || safe?.name || 'Error'}`,
      );
    }
  }
}
