import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { concatMap, from, map, Observable } from 'rxjs';
import {
  AuditActorType,
  AuditOutcome,
  AuditScope,
} from '@prisma/client';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import {
  LOG_ACTIVITY_KEY,
  LogActivityOptions,
} from '../decorators/log-activity.decorator';

// Mapping URL ke Nama Modul yang Ramah Dibaca
const MODULE_NAME_MAP: Record<string, string> = {
  sekolah: 'Sekolah',
  media: 'Media Sekolah',
  'subscription-payments': 'Pembayaran Langganan',
  'app-builds': 'Build Aplikasi Sekolah',
  absensi_siswa: 'Absensi Siswa',
  absensi_pegawai: 'Absensi Pegawai',
  pegawai: 'Pegawai',
  jabatan: 'Jabatan',
  mata_pelajaran: 'Mata Pelajaran',
  daftar_kelas: 'Daftar Kelas',
  daftar_ruangan: 'Ruangan',
  daftar_jurusan: 'Jurusan',
  siswa: 'Siswa',
  orang_tua_wali: 'Orang Tua/Wali',
  presensi: 'Presensi',
  permit: 'Izin/Permit',
  ppdb: 'PPDB',
  pendaftar_ppdb: 'Pendaftar PPDB',
  spp_fee: 'SPP Fee',
  pembayaran_spp: 'Pembayaran SPP',
  grup: 'Grup Pengguna',
  pengguna: 'Pengguna',
  hari_libur: 'Hari Libur',
  hari_libur_tahunan: 'Hari Libur Tahunan',
  waktu_kerja: 'Waktu Kerja',
  jadwal_mata_pelajaran: 'Jadwal Pelajaran',
  galeri: 'Galeri',
  agenda_sekolah: 'Agenda Sekolah',
  daftar_berita: 'Berita',
  tahun_ajaran: 'Tahun Ajaran',
  pengaturan_umum: 'Pengaturan Umum',
  pengumuman: 'Pengumuman',
};

// Mapping role user
const ROLE_MAP: Record<string, string> = {
  admin: 'Admin Sekolah',
  pegawai: 'Pegawai',
};

// Mapping HTTP method ke nama aksi log
const actionMap: Record<string, string> = {
  POST: 'CREATE',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE',
};

// Normalisasi slug (ganti hyphen/underscore) lalu lookup ke MODULE_NAME_MAP
function resolveModuleName(slug: string): string {
  const normalized = slug.replace(/-/g, '_');
  return (
    MODULE_NAME_MAP[normalized] ??
    MODULE_NAME_MAP[slug] ??
    slug.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

type AuditJsonValue =
  | null
  | boolean
  | number
  | string
  | AuditJsonValue[]
  | { [key: string]: AuditJsonValue };

interface ActivityUser {
  id?: unknown;
  sekolah_id?: unknown;
  role?: string;
  name?: string;
  fullname?: string;
  username?: string;
}

interface ActivityRequest {
  method: string;
  url: string;
  body?: unknown;
  user?: ActivityUser;
  ip?: string;
  params?: Record<string, string | undefined>;
}

function resolveModuleSlug(url: string): string {
  const pathParts = url.split('?')[0].split('/').filter(Boolean);
  if (pathParts[0] === 'media') {
    return 'media';
  }
  if (
    pathParts[0] === 'sekolah' &&
    (pathParts.length === 1 || /^\d+$/.test(pathParts[1] ?? ''))
  ) {
    return 'sekolah';
  }
  const scopeIndex = pathParts.findIndex(
    (part) => part === 'sekolah' || part === 'mobile',
  );

  // Route sekolah/mobile selalu berbentuk /scope/:tenant/modul/...
  // Ambil modul setelah tenant agar aksi seperti /meta atau /hero tidak
  // menggantikan nama modul utama.
  if (scopeIndex >= 0 && pathParts[scopeIndex + 2]) {
    return pathParts[scopeIndex + 2];
  }

  const firstMeaningfulPart = pathParts.find(
    (part) =>
      part !== 'sekolah' &&
      part !== 'mobile' &&
      !/^[0-9]+$/.test(part) &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        part,
      ),
  );

  return firstMeaningfulPart || 'general';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

@Injectable()
export class ActivityLoggerInterceptor implements NestInterceptor<
  unknown,
  unknown
> {
  private readonly logger = new Logger(ActivityLoggerInterceptor.name);

  constructor(
    private readonly auditLogService: AuditLogService,
    private readonly reflector: Reflector,
  ) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<unknown>,
  ): Observable<unknown> {
    const request = context.switchToHttp().getRequest<ActivityRequest>();
    const { method, url } = request;

    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return next.handle();
    }

    if (
      url.includes('/auth/login') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/2fa/') ||
      url.includes('/administrator/subscription-payments') ||
      /\/sekolah\/\d+\/app-builds(?:\/|$)/.test(url)
    ) {
      return next.handle();
    }

    const sekolahId = this.resolveSekolahId(request.user?.sekolah_id);
    const adminId = this.resolveSekolahId(request.user?.id);
    const isAdministratorCandidate =
      !sekolahId && adminId !== null && !request.user?.role;
    if (!sekolahId && !isAdministratorCandidate) {
      return next.handle();
    }

    const logOptions = this.reflector.get<LogActivityOptions>(
      LOG_ACTIVITY_KEY,
      context.getHandler(),
    );
    if (logOptions?.skip) {
      return next.handle();
    }

    return next
      .handle()
      .pipe(
        concatMap((response) =>
          from(
            this.saveLog(
              request,
              sekolahId,
              adminId,
              AuditOutcome.SUCCESS,
              response,
              logOptions,
            ),
          ).pipe(map(() => response)),
        ),
      );
  }

  private resolveSekolahId(value: unknown): number | null {
    const sekolahId = Number(value);
    return Number.isSafeInteger(sekolahId) && sekolahId > 0 ? sekolahId : null;
  }

  private resolveAdministratorTargetSchool(
    url: string,
    action: string,
    targetId: unknown,
  ): number | null {
    const matched = url.match(/^\/(?:sekolah|media)\/(\d+)(?:\/|$)/);
    if (matched) return this.resolveSekolahId(matched[1]);
    if (action === 'CREATE' && /^\/sekolah(?:\?|$)/.test(url)) {
      return this.resolveSekolahId(targetId);
    }
    return null;
  }

  private async saveLog(
    request: ActivityRequest,
    sekolahId: number | null,
    adminId: number | null,
    outcome: AuditOutcome,
    response: unknown,
    logOptions?: LogActivityOptions,
  ): Promise<void> {
    const { method, url, body, user, ip, params } = request;
    const moduleNameFallback = resolveModuleName(resolveModuleSlug(url));
    let actionForError = actionMap[method] ?? 'TIDAK_DIKETAHUI';
    let moduleForError = moduleNameFallback;

    try {
      const isAdministratorScope =
        !sekolahId && adminId !== null && !user?.role;
      const userId =
        user?.role === 'admin' ? null : this.resolveSekolahId(user?.id);
      const role = user?.role ?? '';
      const effectiveRole =
        !isAdministratorScope && !role && url.includes('/mobile/')
          ? 'pegawai'
          : role;
      const actorName: string =
        user?.name ||
        user?.fullname ||
        user?.username ||
        ROLE_MAP[effectiveRole] ||
        (isAdministratorScope ? 'Administrator Platform' : 'Sistem');
      const actorRole: string = isAdministratorScope
        ? 'Administrator Platform'
        : ROLE_MAP[effectiveRole] || 'Sistem';
      const actorType = isAdministratorScope
        ? AuditActorType.ADMINISTRATOR
        : effectiveRole === 'pegawai'
          ? AuditActorType.PEGAWAI
          : effectiveRole === 'admin'
            ? AuditActorType.SCHOOL_ADMIN
            : AuditActorType.SYSTEM;

      const action = logOptions?.action
        ? logOptions.action.toUpperCase()
        : (actionMap[method] ?? 'TIDAK_DIKETAHUI');

      const moduleName = logOptions?.module
        ? resolveModuleName(logOptions.module)
        : moduleNameFallback;

      actionForError = action;
      moduleForError = moduleName;

      const entityName = this.findTargetName(response, body);
      const responseData =
        isRecord(response) && isRecord(response.data) ? response.data : null;
      const responseRecord = isRecord(response) ? response : null;
      const bodyRecord = isRecord(body) ? body : null;
      const targetId =
        responseData?.id ??
        responseRecord?.id ??
        params?.id ??
        bodyRecord?.id ??
        null;
      const targetIdDescription = this.toDisplayString(targetId);
      const targetSchoolId = isAdministratorScope
        ? this.resolveAdministratorTargetSchool(url, action, targetId)
        : sekolahId;

      let description: string;

      if (logOptions?.description) {
        const explicitDesc =
          typeof logOptions.description === 'function'
            ? logOptions.description(request, response)
            : logOptions.description;

        description = `${actorRole} "${actorName}" — ${explicitDesc}`;
      } else {
        const verbMap: Record<string, string> = {
          CREATE: 'menambahkan data',
          UPDATE: 'memperbarui data',
          DELETE: 'menghapus data',
        };
        const verb = verbMap[action] ?? action.toLowerCase();

        if (entityName) {
          description = `${actorRole} "${actorName}" ${verb} "${entityName}" di modul ${moduleName}`;
        } else if (targetIdDescription) {
          description = `${actorRole} "${actorName}" ${verb} (ID: ${targetIdDescription}) di modul ${moduleName}`;
        } else {
          description = `${actorRole} "${actorName}" ${verb} di modul ${moduleName}`;
        }
      }

      const meta = {
        actor: { name: actorName, role: actorRole },
        target: {
          id: this.toAuditJson(targetId),
          name: this.toAuditJson(entityName),
        },
        status: outcome,
        body: this.maskSensitiveData(body),
      };

      await this.auditLogService.write({
        scope:
          isAdministratorScope
            ? AuditScope.ADMINISTRATOR
            : AuditScope.SCHOOL,
        actorType,
        actorId: isAdministratorScope
          ? adminId
          : this.resolveSekolahId(user?.id),
        actorName,
        outcome,
        action,
        module: moduleName,
        description,
        sekolahId: targetSchoolId,
        targetType: entityName ? moduleName : null,
        targetId: targetIdDescription,
        ipAddress: typeof ip === 'string' ? ip : null,
        metadata: meta,
      });
    } catch (error: unknown) {
      const safeError = error as { code?: string; name?: string };
      this.logger.error(
        `Gagal menyimpan log [${actionForError}/${moduleForError}]: ${safeError?.code || safeError?.name || 'Error'}`,
      );
    }
  }

  private findTargetName(response: unknown, body: unknown): string | null {
    const candidates: unknown[] = [];
    if (isRecord(response)) {
      candidates.push(response.data, response);
    }
    candidates.push(body);

    const keys = [
      'name',
      'nama',
      'title',
      'judul',
      'username',
      'nama_kelas',
      'nama_mapel',
    ];

    for (const candidate of candidates) {
      if (!isRecord(candidate)) continue;

      for (const key of keys) {
        const value = candidate[key];
        if (typeof value === 'string' && value.trim()) {
          return value.trim();
        }
      }
    }

    return null;
  }

  private maskSensitiveData(
    value: unknown,
    ancestors = new WeakSet<object>(),
  ): AuditJsonValue {
    if (value === undefined) return null;
    if (value === null) return null;
    if (typeof value === 'string' || typeof value === 'boolean') return value;
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : String(value);
    }
    if (typeof value === 'bigint') return value.toString();
    if (typeof value !== 'object') return '[Nilai tidak didukung]';
    if (value instanceof Date) return value.toISOString();
    if (Buffer.isBuffer(value) || ArrayBuffer.isView(value)) {
      return '[Data biner tidak disimpan]';
    }
    if (ancestors.has(value)) return '[Referensi melingkar]';

    ancestors.add(value);

    if (Array.isArray(value)) {
      const maskedArray = value.map((item) =>
        this.maskSensitiveData(item, ancestors),
      );
      ancestors.delete(value);
      return maskedArray;
    }

    const masked: { [key: string]: AuditJsonValue } = {};
    for (const [key, child] of Object.entries(value)) {
      masked[key] = this.isSensitiveKey(key)
        ? '****'
        : this.maskSensitiveData(child, ancestors);
    }
    ancestors.delete(value);

    return masked;
  }

  private toAuditJson(value: unknown): AuditJsonValue {
    if (value === null || value === undefined) return null;
    if (
      typeof value === 'string' ||
      typeof value === 'boolean' ||
      typeof value === 'number'
    ) {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        return String(value);
      }
      return value;
    }

    if (typeof value === 'bigint') return value.toString();
    return '[Nilai tidak didukung]';
  }

  private toDisplayString(value: unknown): string | null {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
    if (typeof value === 'bigint') return value.toString();

    return null;
  }

  private isSensitiveKey(key: string): boolean {
    const normalized = key.toLowerCase().replace(/[-\s]/g, '_');
    return [
      'password',
      'secret',
      'token',
      'api_key',
      'apikey',
      'authorization',
      'cookie',
      'credential',
      'private_key',
      'passcode',
      'otp',
      'totp',
      'recovery',
      'otpauth',
      'keystore',
      'signing',
    ].some((sensitiveKey) => normalized.includes(sensitiveKey));
  }
}
