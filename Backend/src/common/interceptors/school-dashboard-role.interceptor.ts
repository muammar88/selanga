import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import type { Request } from 'express';

@Injectable()
export class SchoolDashboardRoleInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<
      Request & { user?: { role?: string } }
    >();
    const path = String(request.originalUrl || request.url || '')
      .split('?')[0]
      .toLowerCase();
    if (
      (path === '/sekolah' || path.startsWith('/sekolah/')) &&
      request.user?.role === 'pegawai'
    ) {
      throw new ForbiddenException(
        'Dashboard sekolah hanya tersedia untuk administrator sekolah.',
      );
    }
    return next.handle();
  }
}
