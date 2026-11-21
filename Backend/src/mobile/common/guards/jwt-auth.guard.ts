import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable, map } from 'rxjs';

@Injectable()
export class JwtMobileAuthGuard extends AuthGuard('jwt-mobile') {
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
      params?: { uuid?: string };
      user?: {
        sekolah_uuid?: string;
        school?: { uuid?: string };
      };
    }>();
    const routeUuid = request.params?.uuid;
    if (!routeUuid) {
      throw new ForbiddenException(
        'Sesi tidak memiliki akses ke sekolah pada URL.',
      );
    }
    const sessionUuid =
      request.user?.sekolah_uuid ?? request.user?.school?.uuid;
    if (!sessionUuid || sessionUuid !== routeUuid) {
      throw new ForbiddenException(
        'Sesi tidak memiliki akses ke sekolah pada URL.',
      );
    }
    return true;
  }
}
