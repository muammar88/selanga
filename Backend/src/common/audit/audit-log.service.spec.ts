import { sanitizeAuditMetadata } from './audit-log.service';

describe('sanitizeAuditMetadata', () => {
  it('masks secrets recursively without mutating the source payload', () => {
    const source = {
      safe: 'ok',
      password: 'secret',
      nested: {
        recoveryCode: 'recovery',
        list: [{ totp: '123456', label: 'safe' }],
      },
    };

    const result = sanitizeAuditMetadata(source);

    expect(result).toEqual({
      safe: 'ok',
      password: '****',
      nested: {
        recoveryCode: '****',
        list: [{ totp: '****', label: 'safe' }],
      },
    });
    expect(source.password).toBe('secret');
  });

  it('replaces binary values and circular references with safe labels', () => {
    const source: Record<string, unknown> = { file: Buffer.from('x') };
    source.self = source;
    expect(sanitizeAuditMetadata(source)).toEqual({
      file: '[Data biner tidak disimpan]',
      self: '[Referensi melingkar]',
    });
  });
});
