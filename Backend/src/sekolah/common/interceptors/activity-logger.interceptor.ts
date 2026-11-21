import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  LOG_ACTIVITY_KEY,
  LogActivityOptions,
} from '../decorators/log-activity.decorator';

// Mapping URL ke Nama Modul yang Ramah Dibaca
const MODULE_NAME_MAP: Record<string, string> = {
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

@Injectable()
export class ActivityLoggerInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ActivityLoggerInterceptor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url } = request;

    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return next.handle();
    }

    if (url.includes('/auth/login') || url.includes('/auth/refresh')) {
      return next.handle();
    }

    const logOptions = this.reflector.get<LogActivityOptions>(
      LOG_ACTIVITY_KEY,
      context.getHandler(),
    );

    return next.handle().pipe(
      tap((response) => {
        this.saveLog(request, 'SUCCESS', response, logOptions);
      }),
      catchError((err) => {
        return throwError(() => err);
      }),
    );
  }

  private saveLog(
    request: any,
    status: string,
    response: any,
    logOptions?: LogActivityOptions,
  ) {
    const { method, url, body, user, ip, params } = request;

    const sekolah_id = user?.sekolah_id || null;
    const user_id = user?.role === 'admin' ? null : user?.id || null;
    const actorName =
      user?.name || user?.username || ROLE_MAP[user?.role] || 'Sistem';
    const actorRole = ROLE_MAP[user?.role] || 'Sistem';

    const action = logOptions?.action
      ? logOptions.action.toUpperCase()
      : (actionMap[method] ?? 'TIDAK DIKETAHUI');

    const urlParts = url.split('?')[0].split('/').filter(Boolean);
    const isUuid = (s: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
    const isNumericId = (s: string) => /^\d+$/.test(s);

    const meaningfulParts = urlParts.filter(
      (p) => !isUuid(p) && !isNumericId(p),
    );
    const moduleSlug = meaningfulParts[meaningfulParts.length - 1] || 'general';

    const moduleName = logOptions?.module
      ? resolveModuleName(logOptions.module)
      : resolveModuleName(moduleSlug);

    const entityName =
      response?.data?.name ||
      response?.data?.nama ||
      response?.data?.title ||
      response?.data?.judul ||
      response?.data?.username ||
      response?.title ||
      response?.name ||
      response?.nama ||
      body?.name ||
      body?.nama ||
      body?.title ||
      body?.judul ||
      body?.username ||
      null;

    const targetId = response?.data?.id || params?.id || body?.id || null;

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
      } else if (targetId) {
        description = `${actorRole} "${actorName}" ${verb} (ID: ${targetId}) di modul ${moduleName}`;
      } else {
        description = `${actorRole} "${actorName}" ${verb} di modul ${moduleName}`;
      }
    }

    const meta: any = {
      actor: { name: actorName, role: actorRole },
      target: { id: targetId, name: entityName },
      status,
      body: this.maskSensitiveData(body),
    };

    this.prisma.logs
      .create({
        data: {
          sekolah_id: sekolah_id ? Number(sekolah_id) : null,
          user_id: user_id ? Number(user_id) : null,
          action,
          module: moduleName,
          description,
          ip_address: ip,
          meta,
        },
      })
      .catch((error: { code?: string; name?: string }) => {
        this.logger.error(
          `Gagal menyimpan log [${action}/${moduleName}]: ${error.code || error.name || 'Error'}`,
        );
      });
  }

  private maskSensitiveData(data: any): any {
    if (!data || typeof data !== 'object') return data;
    const masked = { ...data };
    for (const key of Object.keys(masked)) {
      if (this.isSensitiveKey(key)) {
        masked[key] = '****';
      } else if (typeof masked[key] === 'object' && masked[key] !== null) {
        masked[key] = this.maskSensitiveData(masked[key]);
      }
    }
    return masked;
  }

  private isSensitiveKey(key: string): boolean {
    const normalized = key.toLowerCase();
    return (
      normalized.includes('password') ||
      normalized.includes('secret') ||
      normalized.endsWith('token') ||
      normalized.includes('api_key') ||
      normalized.includes('apikey') ||
      normalized === 'authorization' ||
      normalized === 'cookie'
    );
  }
}
