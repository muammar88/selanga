import {
  Injectable,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable, map } from 'rxjs';

@Injectable()
export class JWTPegawaiAuthGuard extends AuthGuard('jwt-sekolah') {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // Select the employee session only for routes protected by this guard.
    // School management routes use their own school session.
    context.switchToHttp().getRequest().authCookieName = 'token-pegawai';
    const result = super.canActivate(context);
    if (result instanceof Observable) {
      return result.pipe(map(() => this.assertRouteTenant(context)));
    }
    if (result instanceof Promise) {
      return result.then(() => this.assertRouteTenant(context));
    }
    return this.assertRouteTenant(context);
  }

  handleRequest(err, user, info) {
    if (err || !user || user.role !== 'pegawai') {
      throw err || new UnauthorizedException('Akses hanya untuk pegawai');
    }
    return user;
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
export class JwtPegawaiAuthGuard extends JWTPegawaiAuthGuard {}
