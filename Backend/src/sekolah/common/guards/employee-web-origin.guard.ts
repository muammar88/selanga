import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

const normalizeOrigin = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`,
    );
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    return `${parsed.protocol}//${parsed.host}`.toLowerCase();
  } catch {
    return null;
  }
};

@Injectable()
export class EmployeeWebOriginGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const origin = normalizeOrigin(String(request.get('origin') ?? ''));
    if (!origin) {
      throw new ForbiddenException({
        message:
          'Permintaan absensi browser harus berasal dari origin sekolah yang sah.',
        reason_code: 'csrf_origin_invalid',
      });
    }

    const uuid = request.params?.uuid;
    const school = uuid
      ? await this.prisma.sekolah.findUnique({
          where: { uuid },
          select: {
            site: { select: { url: true, ssl: true } },
          },
        })
      : null;
    if (!school) {
      throw new ForbiddenException({
        message: 'Sesi tidak memiliki akses ke sekolah pada URL.',
        reason_code: 'csrf_origin_invalid',
      });
    }

    const forwardedProto = String(request.get('x-forwarded-proto') ?? '')
      .split(',')[0]
      .trim();
    const requestProtocol = forwardedProto || request.protocol;
    const requestHost = String(request.get('host') ?? '');
    const sameOrigin = normalizeOrigin(`${requestProtocol}://${requestHost}`);
    const allowedOrigins = [school.site?.url, school.site?.ssl]
      .map((value) => (value ? normalizeOrigin(value) : null))
      .filter((value): value is string => value != null);

    if (origin === sameOrigin || allowedOrigins.includes(origin)) {
      return true;
    }

    throw new ForbiddenException({
      message:
        'Permintaan absensi browser berasal dari origin yang tidak diizinkan.',
      reason_code: 'csrf_origin_invalid',
    });
  }
}
