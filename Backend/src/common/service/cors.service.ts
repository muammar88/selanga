import { Injectable, Logger } from '@nestjs/common';
// import { PrismaService } from '../prisma/prisma.service';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CorsService {
  private readonly logger = new Logger(CorsService.name);
  private allowedOrigins = new Set<string>();

  constructor(private prisma: PrismaService) {}

  // 🔥 load dari database
  async loadOrigins() {
    try {
      const sites = await this.prisma.site.findMany();

      //   console.log('SERVICE------11111:');
      //   console.log(sites);
      //   console.log('SERVICE------11111:');

      //   const origins = sites
      //     .flatMap((s) => [s.url, s.ssl])
      //     .filter(Boolean)
      //     .map((o) => this.normalize(o));

      const origins = sites
        .flatMap((s) => [s.url, s.ssl])
        .filter((o): o is string => !!o)
        .map((o) => this.normalize(o));

      this.allowedOrigins = new Set(origins);

      console.log('SERVICE------11111:');
      console.log(this.allowedOrigins);
      console.log('SERVICE------11111:');

      this.logger.log(`CORS loaded: ${this.allowedOrigins.size} origins`);
    } catch (err) {
      this.logger.error('Failed to load CORS origins', err);
    }
  }

  // 🔥 check origin
  isAllowed(origin?: string): boolean {
    console.log('--------');
    console.log(origin);
    console.log('--------');
    if (!origin) return true;

    const normalized = this.normalize(origin);

    return this.allowedOrigins.has(normalized);
  }

  // 🔥 normalize biar konsisten
  private normalize(origin: string): string {
    return origin
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '')
      .toLowerCase();
  }
}
