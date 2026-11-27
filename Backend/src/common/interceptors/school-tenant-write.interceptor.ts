import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { from, lastValueFrom, Observable } from 'rxjs';
import type { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  acquireSchoolTenantWriteLock,
  assertSchoolTenantWritable,
} from '../service/school-tenant-policy';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class SchoolTenantWriteInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    if (READ_METHODS.has(request.method)) {
      return next.handle();
    }

    const sekolahId = Number(
      (request as Request & { user?: { sekolah_id?: unknown } }).user
        ?.sekolah_id,
    );
    if (!Number.isSafeInteger(sekolahId) || sekolahId <= 0) {
      return next.handle();
    }

    return from(
      this.prisma.$transaction(
        async (tx) => {
          await acquireSchoolTenantWriteLock(tx, sekolahId);
          await assertSchoolTenantWritable(tx, sekolahId);
          return lastValueFrom(next.handle());
        },
        { maxWait: 10_000, timeout: 120_000 },
      ),
    );
  }
}
