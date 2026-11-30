import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable, map } from 'rxjs';

@Injectable()
export class JwtSekolahAuthGuard extends AuthGuard('jwt-sekolah') {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const result = super.canActivate(context);
    if (result instanceof Observable) {
      return result.pipe(map(() => this.assertRouteTenant(context)));
    }
    if (result instanceof Promise) {
      return result.then(() => this.assertRouteTenant(context));
    }
    return this.assertRouteTenant(context);
  }

  private assertRouteTenant(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      params?: { uuid?: string; sekolah_uuid?: string };
      user?: { uuid?: string };
    }>();
    const requestedUuids = [
      request.params?.uuid,
      request.params?.sekolah_uuid,
    ].filter((value): value is string => Boolean(value));
    if (
      requestedUuids.length === 0 ||
      requestedUuids.some(
        (uuid) =>
          uuid.toLowerCase() !== request.user?.uuid?.toLowerCase(),
      )
    ) {
      throw new ForbiddenException(
        'Sesi tidak memiliki akses ke sekolah pada URL.',
      );
    }
    return true;
  }
}

@Injectable()
export class SekolahTenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Sesi tidak valid.');
    }

    const requestedUuids = [
      request.params?.uuid,
      request.params?.sekolah_uuid,
    ].filter((value): value is string => Boolean(value));

    if (
      requestedUuids.length === 0 ||
      requestedUuids.some(
        (uuid) => uuid.toLowerCase() !== user.uuid?.toLowerCase(),
      )
    ) {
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

    const requestedUuids = [
      request.params?.uuid,
      request.params?.sekolah_uuid,
    ].filter((value): value is string => Boolean(value));

    if (
      user.role !== 'admin' ||
      requestedUuids.length === 0 ||
      requestedUuids.some(
        (uuid) => uuid.toLowerCase() !== user.uuid?.toLowerCase(),
      )
    ) {
      throw new ForbiddenException(
        'Hanya admin sekolah pada tenant ini yang dapat mengakses berkas.',
      );
    }

    return true;
  }
}
