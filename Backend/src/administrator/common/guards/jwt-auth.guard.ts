import { Injectable } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import {
  ADMIN_ACCESS_MODE,
  ADMIN_ACCESS_TABS,
  type AdminAccessMode,
} from '../admin-access.decorator';
import { AdminAccessPolicyService } from '../admin-access-policy.service';

@Injectable()
export class JwtAdminAuthGuard extends AuthGuard('jwt-admin') {
  constructor(
    private readonly reflector: Reflector,
    private readonly policy: AdminAccessPolicyService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext) {
    const authenticated = await super.canActivate(context);
    if (!authenticated) return false;
    const request = context.switchToHttp().getRequest<{ user?: { id?: number } }>();
    const adminId = request.user?.id;
    if (!Number.isSafeInteger(adminId)) return false;
    const mode =
      this.reflector.getAllAndOverride<AdminAccessMode>(ADMIN_ACCESS_MODE, [
        context.getHandler(),
        context.getClass(),
      ]) ?? 'ADMINISTRATOR';
    const requiredTabs =
      this.reflector.getAllAndOverride<string[]>(ADMIN_ACCESS_TABS, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    await this.policy.assertAllowed(adminId as number, mode, requiredTabs);
    return true;
  }
}
