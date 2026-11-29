import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserService } from 'src/administrator/user/user.service';
import { AdminSystemRole } from '@prisma/client';

interface JwtPayload {
  sub: number;
  username: string;
  fullname: string;
  type: 'access';
  aud: string;
  iss: string;
  ver: number;
  mfa: boolean;
  auth_method: 'password' | 'password_totp' | 'password_recovery';
}

@Injectable()
export class JwtAdminStrategy extends PassportStrategy(Strategy, 'jwt-admin') {
  constructor(
    private configService: ConfigService,
    private userService: UserService,
  ) {
    super({
      jwtFromRequest: (req: any) => {
        let token = null;
        if (req && req.cookies) {
          token = req.cookies['token-admin'];
        }
        return token;
      },
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
      issuer: 'selanga-api',
      audience: 'selanga-administrator',
    });
  }

  async validate(payload: JwtPayload) {
    if (
      payload.type !== 'access' ||
      !Number.isSafeInteger(payload.sub) ||
      typeof payload.ver !== 'number'
    ) {
      throw new UnauthorizedException();
    }

    const user = await this.userService.findOneById(payload.sub);

    if (
      !user ||
      !user.is_active ||
      user.security_version !== payload.ver ||
      (user.two_factor_enabled_at !== null && !payload.mfa)
    ) {
      throw new UnauthorizedException();
    }

    return {
      id: user.id,
      username: user.username,
      fullname: user.fullname,
      security_version: user.security_version,
      systemRole: user.system_role,
      groupId: user.group_id,
      isActive: user.is_active,
      allowedTabPaths:
        user.system_role === AdminSystemRole.ADMINISTRATOR
          ? null
          : (user.adminGroup?.allowed_tab_paths ?? []),
      mfaVerified: payload.mfa,
      authMethod: payload.auth_method,
    };
  }
}
