import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JWTPegawaiAuthGuard extends AuthGuard('jwt-sekolah') {
  canActivate(context: ExecutionContext) {
    // Select the employee session only for routes protected by this guard.
    // School management routes use their own school session.
    context.switchToHttp().getRequest().authCookieName = 'token-pegawai';
    return super.canActivate(context);
  }

  handleRequest(err, user, info) {
    if (err || !user || user.role !== 'pegawai') {
      throw err || new UnauthorizedException('Akses hanya untuk pegawai');
    }
    return user;
  }
}

@Injectable()
export class JwtPegawaiAuthGuard extends JWTPegawaiAuthGuard {}
