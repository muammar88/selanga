import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CorsService {
  private readonly logger = new Logger(CorsService.name);
  private allowedOrigins = new Set<string>();

  constructor(private prisma: PrismaService) {}

  async loadOrigins() {
    try {
      const sites = await this.prisma.site.findMany({
        select: { url: true, ssl: true },
      });

      const isDev = process.env.NODE_ENV === 'development';

      const origins = sites.flatMap((s) => {
        const urls = [s.url, s.ssl].filter((o): o is string => !!o);

        return urls.flatMap((url) => {
          const normalized = this.normalize(url);

          return [
            normalized.port
              ? `${normalized.origin}:${normalized.port}`
              : normalized.origin,
            normalized.port
              ? `api.${normalized.origin}:${process.env.PORT}`
              : `api.${normalized.origin}`,
          ];
        });
      });

      this.allowedOrigins = new Set(origins);
      this.logger.log(`CORS loaded: ${this.allowedOrigins.size} origins`);
    } catch (err) {
      this.logger.error(
        `Failed to load CORS origins: ${
          err instanceof Error ? err.name : 'Error'
        }`,
      );
    }
  }

  // 🔥 check origin
  isAllowed(origin?: string): boolean {
    if (!origin) return true;
    const normalized = this.normalize(origin);
    return this.allowedOrigins.has(normalized.cleaned);
  }

  validateOrigin(
    origin: string | undefined,
    callback: (error: Error | null, allowed?: boolean) => void,
  ): void {
    try {
      if (!origin || this.isAllowed(origin)) {
        callback(null, true);
        return;
      }
      callback(
        new ForbiddenException('Origin tidak diizinkan oleh CORS'),
        false,
      );
    } catch (error) {
      this.logger.warn(
        `CORS validation failed: ${
          error instanceof Error ? error.name : 'Error'
        }`,
      );
      callback(new ForbiddenException('Validasi CORS gagal'), false);
    }
  }

  private normalize(origin: string): {
    cleaned: string;
    origin: string;
    port: number | null;
  } {
    // hapus protocol & slash belakang
    const cleaned = origin
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '')
      .toLowerCase();

    // regex ambil host dan port
    const match = cleaned.match(/^([^:]+)(?::(\d+))?$/);

    return {
      cleaned,
      origin: match?.[1] || cleaned,
      port: match?.[2] ? Number(match[2]) : null,
    };
  }
}
