import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Admin,
  AuditActorType,
  AuditOutcome,
  AuditScope,
  Prisma,
} from '@prisma/client';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import {
  SETTINGS_ENCRYPTION_KEY_ENV,
  SETTINGS_ENCRYPTION_KEY_VERSION_ENV,
  SettingsSecretConfigurationError,
  SettingsSecretDecryptionError,
  SettingsSecretEncryption,
  SettingsSecretFormatError,
} from 'src/common/security/settings-secret-encryption';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { TotpService } from './totp.service';

const SETUP_TTL_MS = 10 * 60 * 1000;
const MAX_ACCOUNT_FAILURES = 10;
const LOCK_DURATION_MS = 15 * 60 * 1000;
type FactorKind = 'totp' | 'recovery';

@Injectable()
export class AdminMfaService {
  private readonly logger = new Logger(AdminMfaService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditLogService,
    private readonly totp: TotpService,
  ) {}

  async status(adminId: number) {
    const admin = await this.prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        two_factor_enabled_at: true,
        totp_locked_until: true,
        _count: {
          select: {
            recoveryCodes: {
              where: { consumed_at: null },
            },
          },
        },
      },
    });
    if (!admin) throw new NotFoundException('Administrator tidak ditemukan');

    return {
      data: {
        enabled: admin.two_factor_enabled_at !== null,
        enabledAt: admin.two_factor_enabled_at?.toISOString() ?? null,
        recoveryCodesRemaining: admin._count.recoveryCodes,
        lockedUntil: admin.totp_locked_until?.toISOString() ?? null,
      },
    };
  }

  async setup(adminId: number, password: string) {
    const admin = await this.requireAdmin(adminId);
    if (!(await bcrypt.compare(password, admin.password))) {
      throw new UnauthorizedException('Password saat ini tidak sesuai');
    }
    if (admin.two_factor_enabled_at) {
      throw new ConflictException('2FA sudah aktif untuk akun ini');
    }

    const secret = this.totp.generateSecret();
    const setupId = randomUUID();
    const encrypted = this.encryptSecret(
      adminId,
      'pending',
      secret,
      admin.security_version,
    );
    const expiresAt = new Date(Date.now() + SETUP_TTL_MS);
    await this.prisma.admin.update({
      where: { id: adminId },
      data: {
        pending_totp_secret: encrypted,
        pending_totp_setup_id: setupId,
        pending_totp_expires_at: expiresAt,
      },
    });
    await this.safeAudit({
      scope: AuditScope.ADMINISTRATOR,
      actorType: AuditActorType.ADMINISTRATOR,
      actorId: admin.id,
      actorName: admin.fullname,
      outcome: AuditOutcome.SUCCESS,
      action: '2FA_SETUP_STARTED',
      module: 'Keamanan Administrator',
      description: 'Pengaturan 2FA dimulai setelah verifikasi password.',
      targetType: 'ADMINISTRATOR',
      targetId: String(admin.id),
    });

    return {
      data: {
        setupId,
        expiresAt: expiresAt.toISOString(),
        manualKey: secret,
        otpauthUri: this.totp.keyUri(admin.username, secret),
      },
    };
  }

  async enable(adminId: number, setupId: string, totp: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        await this.lockAdmin(tx, adminId);
        const admin = await this.requireAdmin(adminId, tx);
        if (
          !admin.pending_totp_secret ||
          admin.pending_totp_setup_id !== setupId ||
          !admin.pending_totp_expires_at ||
          admin.pending_totp_expires_at <= new Date()
        ) {
          throw new ConflictException(
            'Sesi pengaturan 2FA kedaluwarsa. Mulai pengaturan ulang.',
          );
        }

        const pending = this.decryptSecretPayload(
          adminId,
          'pending',
          admin.pending_totp_secret,
        );
        if (pending.securityVersion !== admin.security_version) {
          throw new ConflictException(
            'Versi keamanan berubah. Mulai pengaturan 2FA kembali.',
          );
        }
        const pendingSecret = pending.secret;
        let step: number;
        try {
          step = this.totp.verify(totp, pendingSecret);
        } catch {
          await this.registerFactorFailure(tx, admin, null);
          return { failed: true as const };
        }
        const recoveryCodes = await this.createRecoveryCodes(
          tx,
          adminId,
          randomUUID(),
        );
        const updated = await tx.admin.update({
          where: { id: adminId },
          data: {
            two_factor_enabled_at: new Date(),
            encrypted_totp_secret: this.encryptSecret(
              adminId,
              'active',
              pendingSecret,
            ),
            pending_totp_secret: null,
            pending_totp_setup_id: null,
            pending_totp_expires_at: null,
            last_accepted_totp_step: BigInt(step),
            security_version: { increment: 1 },
            failed_totp_attempts: 0,
            totp_locked_until: null,
          },
          select: {
            id: true,
            username: true,
            fullname: true,
            security_version: true,
          },
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: adminId,
            actorName: updated.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: '2FA_ENABLED',
            module: 'Keamanan Administrator',
            description: '2FA authenticator berhasil diaktifkan.',
            targetType: 'ADMINISTRATOR',
            targetId: String(adminId),
          },
          tx,
        );
        return { failed: false as const, admin: updated, recoveryCodes };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.failed) {
      throw new UnauthorizedException(
        'Kode TOTP tidak valid atau sudah digunakan',
      );
    }
    return {
      data: {
        enabled: true,
        recoveryCodes: result.recoveryCodes,
      },
      sessionIdentity: result.admin,
    };
  }

  async regenerateRecovery(
    adminId: number,
    password: string,
    kind: FactorKind,
    code: string,
  ) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        await this.lockAdmin(tx, adminId);
        const admin = await this.requireAdmin(adminId, tx);
        if (
          !(await this.assertPasswordAndFactor(
            tx,
            admin,
            password,
            kind,
            code,
          ))
        ) {
          await this.audit.write(
            {
              scope: AuditScope.ADMINISTRATOR,
              actorType: AuditActorType.ADMINISTRATOR,
              actorId: adminId,
              actorName: admin.fullname,
              outcome: AuditOutcome.FAILED,
              action: '2FA_RECOVERY_REGENERATE_FAILED',
              module: 'Keamanan Administrator',
              description: 'Regenerasi kode pemulihan gagal.',
              targetType: 'ADMINISTRATOR',
              targetId: String(adminId),
            },
            tx,
          );
          return { failed: true as const };
        }
        await tx.adminRecoveryCode.deleteMany({ where: { admin_id: adminId } });
        const recoveryCodes = await this.createRecoveryCodes(
          tx,
          adminId,
          randomUUID(),
        );
        const updated = await tx.admin.update({
          where: { id: adminId },
          data: {
            security_version: { increment: 1 },
            failed_totp_attempts: 0,
            totp_locked_until: null,
          },
          select: {
            id: true,
            username: true,
            fullname: true,
            security_version: true,
          },
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: adminId,
            actorName: updated.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: '2FA_RECOVERY_REGENERATED',
            module: 'Keamanan Administrator',
            description: 'Kode pemulihan 2FA dibuat ulang.',
            targetType: 'ADMINISTRATOR',
            targetId: String(adminId),
          },
          tx,
        );
        return { failed: false as const, admin: updated, recoveryCodes };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.failed) throw new UnauthorizedException(
      'Kode 2FA tidak valid atau sudah digunakan',
    );
    return {
      data: { recoveryCodes: result.recoveryCodes },
      sessionIdentity: result.admin,
    };
  }

  async disable(
    adminId: number,
    password: string,
    kind: FactorKind,
    code: string,
  ) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        await this.lockAdmin(tx, adminId);
        const admin = await this.requireAdmin(adminId, tx);
        if (
          !(await this.assertPasswordAndFactor(
            tx,
            admin,
            password,
            kind,
            code,
          ))
        ) {
          await this.audit.write(
            {
              scope: AuditScope.ADMINISTRATOR,
              actorType: AuditActorType.ADMINISTRATOR,
              actorId: adminId,
              actorName: admin.fullname,
              outcome: AuditOutcome.FAILED,
              action: '2FA_DISABLE_FAILED',
              module: 'Keamanan Administrator',
              description: 'Percobaan menonaktifkan 2FA gagal.',
              targetType: 'ADMINISTRATOR',
              targetId: String(adminId),
            },
            tx,
          );
          return { failed: true as const };
        }
        await tx.adminRecoveryCode.deleteMany({ where: { admin_id: adminId } });
        await tx.adminLoginChallenge.updateMany({
          where: { admin_id: adminId, consumed_at: null },
          data: { consumed_at: new Date() },
        });
        const updated = await tx.admin.update({
          where: { id: adminId },
          data: {
            two_factor_enabled_at: null,
            encrypted_totp_secret: null,
            pending_totp_secret: null,
            pending_totp_setup_id: null,
            pending_totp_expires_at: null,
            last_accepted_totp_step: null,
            security_version: { increment: 1 },
            failed_totp_attempts: 0,
            totp_locked_until: null,
          },
          select: {
            id: true,
            username: true,
            fullname: true,
            security_version: true,
          },
        });
        await this.audit.write(
          {
            scope: AuditScope.ADMINISTRATOR,
            actorType: AuditActorType.ADMINISTRATOR,
            actorId: adminId,
            actorName: updated.fullname,
            outcome: AuditOutcome.SUCCESS,
            action: '2FA_DISABLED',
            module: 'Keamanan Administrator',
            description: '2FA dinonaktifkan setelah verifikasi ulang.',
            targetType: 'ADMINISTRATOR',
            targetId: String(adminId),
          },
          tx,
        );
        return { failed: false as const, admin: updated };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.failed) throw new UnauthorizedException(
      'Kode 2FA tidak valid atau sudah digunakan',
    );
    return {
      data: { enabled: false },
      sessionIdentity: result.admin,
    };
  }

  async createLoginChallenge(adminId: number, securityVersion: number) {
    const raw = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await this.prisma.adminLoginChallenge.create({
      data: {
        admin_id: adminId,
        secret_hash: this.sha256(raw),
        expires_at: expiresAt,
        security_version: securityVersion,
      },
    });
    return { challenge: raw, expiresAt };
  }

  async consumeLoginChallenge(
    challenge: string,
    kind: FactorKind,
    code: string,
  ) {
    if (!challenge) {
      throw new UnauthorizedException('Challenge 2FA tidak tersedia');
    }

    const result = await this.prisma.$transaction(
      async (tx) => {
        const challengeRecord = await tx.adminLoginChallenge.findUnique({
          where: { secret_hash: this.sha256(challenge) },
        });
        if (!challengeRecord) {
          throw new UnauthorizedException('Challenge 2FA tidak valid');
        }

        await this.lockAdmin(tx, challengeRecord.admin_id);
        await tx.$queryRaw`
          SELECT "id" FROM "AdminLoginChallenge"
          WHERE "id" = ${challengeRecord.id}::uuid
          FOR UPDATE
        `;
        const current = await tx.adminLoginChallenge.findUnique({
          where: { id: challengeRecord.id },
        });
        if (
          !current ||
          current.consumed_at ||
          current.expires_at <= new Date() ||
          current.attempts >= 5
        ) {
          throw new UnauthorizedException(
            'Challenge 2FA kedaluwarsa. Mulai login kembali.',
          );
        }

        const admin = await this.requireAdmin(current.admin_id, tx);
        if (
          !admin.two_factor_enabled_at ||
          !admin.encrypted_totp_secret ||
          admin.security_version !== current.security_version
        ) {
          throw new UnauthorizedException('Sesi keamanan sudah berubah');
        }
        this.assertNotLocked(admin);

        try {
          await this.consumeFactor(tx, admin, kind, code);
        } catch {
          await this.registerFactorFailure(tx, admin, current.id);
          await this.audit.write(
            {
              scope: AuditScope.ADMINISTRATOR,
              actorType: AuditActorType.ADMINISTRATOR,
              actorId: admin.id,
              actorName: admin.fullname,
              outcome: AuditOutcome.FAILED,
              action: 'LOGIN_2FA_FAILED',
              module: 'Autentikasi Administrator',
              description: 'Kode verifikasi 2FA tidak valid.',
              targetType: 'ADMINISTRATOR',
              targetId: String(admin.id),
            },
            tx,
          );
          return { failed: true as const };
        }

        const consumed = await tx.adminLoginChallenge.updateMany({
          where: {
            id: current.id,
            consumed_at: null,
            attempts: { lt: 5 },
          },
          data: { consumed_at: new Date() },
        });
        if (consumed.count !== 1) {
          throw new UnauthorizedException('Challenge 2FA sudah digunakan');
        }
        await tx.admin.update({
          where: { id: admin.id },
          data: { failed_totp_attempts: 0, totp_locked_until: null },
        });

        return {
          failed: false as const,
          id: admin.id,
          username: admin.username,
          fullname: admin.fullname,
          security_version: admin.security_version,
          authMethod: kind === 'recovery' ? 'password_recovery' : 'password_totp',
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.failed) {
      throw new UnauthorizedException(
        'Kode verifikasi 2FA tidak valid atau sudah digunakan',
      );
    }
    return result;
  }

  async cancelChallenge(challenge: string) {
    if (!challenge) return;
    await this.prisma.adminLoginChallenge.updateMany({
      where: {
        secret_hash: this.sha256(challenge),
        consumed_at: null,
      },
      data: { consumed_at: new Date() },
    });
  }

  async clearPending(adminId: number) {
    await this.prisma.admin.update({
      where: { id: adminId },
      data: {
        pending_totp_secret: null,
        pending_totp_setup_id: null,
        pending_totp_expires_at: null,
      },
    });
  }

  private async assertPasswordAndFactor(
    tx: Prisma.TransactionClient,
    admin: AdminSecurityRecord,
    password: string,
    kind: FactorKind,
    code: string,
  ): Promise<boolean> {
    if (!(await bcrypt.compare(password, admin.password))) {
      throw new UnauthorizedException('Password saat ini tidak sesuai');
    }
    if (!admin.two_factor_enabled_at || !admin.encrypted_totp_secret) {
      throw new ConflictException('2FA belum aktif');
    }
    this.assertNotLocked(admin);
    try {
      await this.consumeFactor(tx, admin, kind, code);
    } catch {
      await this.registerFactorFailure(tx, admin, null);
      return false;
    }
    return true;
  }

  private async consumeFactor(
    tx: Prisma.TransactionClient,
    admin: AdminSecurityRecord,
    kind: FactorKind,
    code: string,
  ) {
    if (kind === 'totp') {
      const secret = this.decryptSecretPayload(
        admin.id,
        'active',
        admin.encrypted_totp_secret!,
      ).secret;
      const step = this.totp.verify(code, secret);
      const lastStep = admin.last_accepted_totp_step;
      if (lastStep !== null && BigInt(step) <= lastStep) {
        throw new UnauthorizedException('Kode TOTP sudah digunakan');
      }
      const consumed = await tx.admin.updateMany({
        where: {
          id: admin.id,
          OR: [
            { last_accepted_totp_step: null },
            { last_accepted_totp_step: { lt: BigInt(step) } },
          ],
        },
        data: { last_accepted_totp_step: BigInt(step) },
      });
      if (consumed.count !== 1) {
        throw new UnauthorizedException('Kode TOTP sudah digunakan');
      }
      return;
    }

    const normalized = this.normalizeRecoveryCode(code);
    if (normalized.length < 16) {
      throw new UnauthorizedException('Kode pemulihan tidak valid');
    }
    const consumed = await tx.adminRecoveryCode.updateMany({
      where: {
        admin_id: admin.id,
        code_hash: this.sha256(normalized),
        consumed_at: null,
      },
      data: { consumed_at: new Date() },
    });
    if (consumed.count !== 1) {
      throw new UnauthorizedException('Kode pemulihan tidak valid');
    }
  }

  private async registerFactorFailure(
    tx: Prisma.TransactionClient,
    admin: AdminSecurityRecord,
    challengeId: string | null,
  ) {
    if (challengeId) {
      await tx.adminLoginChallenge.update({
        where: { id: challengeId },
        data: { attempts: { increment: 1 } },
      });
    }
    const failures = admin.failed_totp_attempts + 1;
    await tx.admin.update({
      where: { id: admin.id },
      data: {
        failed_totp_attempts: failures,
        ...(failures >= MAX_ACCOUNT_FAILURES
          ? { totp_locked_until: new Date(Date.now() + LOCK_DURATION_MS) }
          : {}),
      },
    });
  }

  private assertNotLocked(admin: AdminSecurityRecord) {
    if (admin.totp_locked_until && admin.totp_locked_until > new Date()) {
      throw new UnauthorizedException(
        'Verifikasi 2FA dibatasi sementara. Coba lagi nanti.',
      );
    }
  }

  private async createRecoveryCodes(
    tx: Prisma.TransactionClient,
    adminId: number,
    generation: string,
  ) {
    const plaintext = Array.from({ length: 10 }, () =>
      randomBytes(16)
        .toString('hex')
        .toUpperCase()
        .match(/.{4}/g)!
        .join('-'),
    );
    await tx.adminRecoveryCode.createMany({
      data: plaintext.map((code) => ({
        admin_id: adminId,
        code_hash: this.sha256(this.normalizeRecoveryCode(code)),
        generation,
      })),
    });
    return plaintext;
  }

  private normalizeRecoveryCode(code: string) {
    return code.replace(/[\s-]/g, '').toUpperCase();
  }

  private sha256(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private encryptSecret(
    adminId: number,
    purpose: string,
    secret: string,
    securityVersion?: number,
  ) {
    try {
      return this.encryption().encrypt(
        JSON.stringify({ adminId, purpose, secret, securityVersion }),
      );
    } catch (error) {
      if (
        error instanceof SettingsSecretConfigurationError ||
        error instanceof SettingsSecretFormatError
      ) {
        throw new ServiceUnavailableException(
          'Konfigurasi keamanan 2FA belum siap',
        );
      }
      throw error;
    }
  }

  private decryptSecretPayload(
    adminId: number,
    purpose: string,
    envelope: string,
  ) {
    try {
      const parsed = JSON.parse(this.encryption().decrypt(envelope)) as {
        adminId?: unknown;
        purpose?: unknown;
        secret?: unknown;
        securityVersion?: unknown;
      };
      if (
        parsed.adminId !== adminId ||
        parsed.purpose !== purpose ||
        typeof parsed.secret !== 'string' ||
        !parsed.secret
      ) {
        throw new UnauthorizedException('Secret 2FA tidak valid');
      }
      return {
        secret: parsed.secret,
        securityVersion:
          typeof parsed.securityVersion === 'number'
            ? parsed.securityVersion
            : null,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      if (
        error instanceof SettingsSecretConfigurationError ||
        error instanceof SettingsSecretDecryptionError ||
        error instanceof SettingsSecretFormatError
      ) {
        throw new ServiceUnavailableException(
          'Secret 2FA tidak dapat diverifikasi. Hubungi operator.',
        );
      }
      throw new ServiceUnavailableException(
        'Secret 2FA tidak dapat diverifikasi. Hubungi operator.',
      );
    }
  }

  private encryption() {
    const key =
      this.config.get<string>('MFA_ENCRYPTION_KEY')?.trim() ||
      this.config.get<string>(SETTINGS_ENCRYPTION_KEY_ENV)?.trim();
    const version =
      this.config.get<string>('MFA_ENCRYPTION_KEY_VERSION')?.trim() ||
      this.config.get<string>(SETTINGS_ENCRYPTION_KEY_VERSION_ENV)?.trim() ||
      '1';
    return new SettingsSecretEncryption(key, version);
  }

  private async requireAdmin(
    id: number,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<Admin> {
    const admin = await tx.admin.findUnique({ where: { id } });
    if (!admin || !admin.is_active) {
      throw new UnauthorizedException('Akun administrator tidak aktif');
    }
    return admin;
  }

  private async safeAudit(input: Parameters<AuditLogService['write']>[0]) {
    try {
      await this.audit.write(input);
    } catch (error) {
      const safe = error as { code?: string; name?: string };
      this.logger.error(
        `Gagal menulis audit 2FA: ${safe?.code || safe?.name || 'Error'}`,
      );
    }
  }

  private async lockAdmin(
    tx: Prisma.TransactionClient,
    adminId: number,
  ): Promise<void> {
    await tx.$queryRaw`
      SELECT "id" FROM "Admin" WHERE "id" = ${adminId} FOR UPDATE
    `;
  }
}

type AdminSecurityRecord = Admin;
