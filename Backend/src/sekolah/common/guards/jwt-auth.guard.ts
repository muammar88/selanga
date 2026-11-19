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
export class SekolahAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Sesi tidak valid.');
    }

    if (user.role !== 'admin' || user.uuid !== request.params.uuid) {
      throw new ForbiddenException(
        'Hanya admin sekolah pada tenant ini yang dapat mengakses berkas.',
      );
    }

    return true;
  }
}
