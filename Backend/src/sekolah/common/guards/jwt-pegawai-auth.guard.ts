import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JWTPegawaiAuthGuard extends AuthGuard('jwt-sekolah') {
  canActivate(context: ExecutionContext) {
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
