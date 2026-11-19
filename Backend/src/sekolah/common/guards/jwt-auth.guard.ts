import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtSekolahAuthGuard extends AuthGuard('jwt-sekolah') {}

@Injectable()
export class SekolahTenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Sesi tidak valid.');
    }

    const requestedUuid = request.params?.uuid ?? request.params?.sekolah_uuid;

    if (!requestedUuid || user.uuid !== requestedUuid) {
      throw new ForbiddenException(
        'Sesi tidak memiliki akses ke sekolah pada URL.',
      );
    }

    return true;
  }
}

@Injectable()
export class SekolahAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Sesi tidak valid.');
    }

    const requestedUuid = request.params?.uuid ?? request.params?.sekolah_uuid;

    if (user.role !== 'admin' || user.uuid !== requestedUuid) {
      throw new ForbiddenException(
        'Hanya admin sekolah pada tenant ini yang dapat mengakses berkas.',
      );
    }

    return true;
  }
}
