import { Injectable, UnauthorizedException } from '@nestjs/common';
import { authenticator } from 'otplib';

authenticator.options = {
  digits: 6,
  step: 30,
  window: 1,
};

@Injectable()
export class TotpService {
  generateSecret() {
    return authenticator.generateSecret();
  }

  keyUri(username: string, secret: string) {
    return authenticator.keyuri(username, 'Selanga', secret);
  }

  verify(code: string, secret: string, now = Date.now()): number {
    if (!/^\d{6}$/.test(code.trim())) {
      throw new UnauthorizedException('Kode TOTP harus enam digit');
    }
    const delta = authenticator.checkDelta(code.trim(), secret);
    if (delta === null || !Number.isInteger(delta)) {
      throw new UnauthorizedException('Kode TOTP tidak valid');
    }
    return Math.floor(now / 30_000) + delta;
  }
}
