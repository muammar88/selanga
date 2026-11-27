import { TotpService } from './totp.service';

describe('TotpService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('matches the RFC 6238 SHA-1 six-digit vector and returns its step', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(59_000));
    const service = new TotpService();
    const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    expect(service.verify('287082', secret, 59_000)).toBe(1);
  });

  it('rejects non-digit input without attempting a match', () => {
    const service = new TotpService();
    expect(() =>
      service.verify('12a456', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 59_000),
    ).toThrow('enam digit');
  });
});
