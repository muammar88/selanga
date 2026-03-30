import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtSekolahAuthGuard extends AuthGuard('jwt-sekolah') {}
