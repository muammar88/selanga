import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtMobileAuthGuard extends AuthGuard('jwt-mobile') {}
