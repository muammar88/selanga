import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';
import { Observable, of, throwError } from 'rxjs';
import { LoggingInterceptor } from './logging.interceptor';

describe('LoggingInterceptor', () => {
  let interceptor: LoggingInterceptor;
  let log: jest.SpyInstance;
  let logError: jest.SpyInstance;

  beforeEach(() => {
    interceptor = new LoggingInterceptor();
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const createContext = (request: Record<string, any>): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ statusCode: 200 }),
      }),
    }) as unknown as ExecutionContext;

  const createNext = (
    observable: Observable<unknown> = of({ ok: true }),
  ): CallHandler & { handle: jest.Mock } => ({
    handle: jest.fn(() => observable),
  });

  const requestLog = () =>
    log.mock.calls.map(([message]) => String(message)).join('\n');

  it('masks nested setting secrets in JSON request logs', () => {
    const request = {
      method: 'PUT',
      url: '/sekolah/school-a/pengaturan-umum',
      headers: { 'content-type': 'application/json' },
      body: {
        name: 'Sekolah Uji',
        settings: {
          access_token: 'dummy-access-token',
          nested: {
            refresh_token: 'dummy-refresh-token',
          },
        },
      },
      user: { username: 'tester' },
    };
    const next = createNext();

    interceptor.intercept(createContext(request), next).subscribe();

    expect(requestLog()).not.toContain('dummy-access-token');
    expect(requestLog()).not.toContain('dummy-refresh-token');
    expect(requestLog()).toContain('Sekolah Uji');
    expect(next.handle).toHaveBeenCalledTimes(1);
  });

  it('masks TOTP, recovery, otpauth URI, and keystore fields', () => {
    const request = {
      method: 'POST',
      url: '/auth/2fa/enable',
      headers: { 'content-type': 'application/json' },
      body: {
        setupId: 'safe-id',
        totp: '012345',
        recoveryCode: 'AAAA-BBBB-CCCC-DDDD',
        otpauthUri: 'otpauth://totp/Selanga:admin?secret=SHOULD_NOT_LOG',
        signingPassword: 'dummy-signing-password',
      },
    };
    interceptor.intercept(createContext(request), createNext()).subscribe();

    expect(requestLog()).not.toContain('012345');
    expect(requestLog()).not.toContain('AAAA-BBBB-CCCC-DDDD');
    expect(requestLog()).not.toContain('SHOULD_NOT_LOG');
    expect(requestLog()).not.toContain('dummy-signing-password');
    expect(requestLog()).toContain('safe-id');
  });

  it.each([undefined, null, {}])(
    'logs multipart requests without failing when body is %s',
    (body) => {
      const request = {
        method: 'PUT',
        url: '/sekolah/school-a/pengaturan-umum',
        headers: {
          'content-type': 'multipart/form-data; boundary=dummy-boundary',
        },
        body,
        user: { username: 'admin-a' },
      };
      const next = createNext();

      expect(() =>
        interceptor.intercept(createContext(request), next).subscribe(),
      ).not.toThrow();

      expect(next.handle).toHaveBeenCalledTimes(1);
      expect(requestLog()).toContain('[Multipart/Form-Data]');
      expect(requestLog()).not.toContain('Fields:');
    },
  );

  it('logs available multipart fields without mutating the request body', () => {
    const request = {
      method: 'PUT',
      url: '/sekolah/school-a/pengaturan-umum',
      headers: {
        'content-type': 'multipart/form-data; boundary=dummy-boundary',
      },
      body: {
        name: 'Sekolah Uji',
        primary_color: '#FFFFFF',
        secondary_color: '#0F2155',
      },
      user: { username: 'admin-a' },
    };
    const originalBody = request.body;
    const next = createNext();

    interceptor.intercept(createContext(request), next).subscribe();

    expect(request.body).toBe(originalBody);
    expect(request.body).toEqual({
      name: 'Sekolah Uji',
      primary_color: '#FFFFFF',
      secondary_color: '#0F2155',
    });
    expect(next.handle).toHaveBeenCalledTimes(1);
    expect(requestLog()).toContain('[Multipart/Form-Data]');
    expect(requestLog()).toContain('Sekolah Uji');
  });

  it('masks nested secrets in multipart fields', () => {
    const request = {
      method: 'PATCH',
      url: '/sekolah/school-a/pengaturan-umum/meta',
      headers: {
        'content-type': 'multipart/form-data; boundary=dummy-boundary',
      },
      body: {
        settings: {
          access_token: 'dummy-multipart-access',
          password: 'dummy-multipart-password',
        },
      },
    };
    const next = createNext();

    interceptor.intercept(createContext(request), next).subscribe();

    expect(requestLog()).not.toContain('dummy-multipart-access');
    expect(requestLog()).not.toContain('dummy-multipart-password');
    expect(requestLog()).toContain('*********');
    expect(next.handle).toHaveBeenCalledTimes(1);
  });

  it('masks sensitive query parameters in request and error logs', () => {
    const request = {
      method: 'POST',
      url: '/auth/login?access_token=dummy-query-token&token=raw-token',
      headers: { 'content-type': 'application/json' },
      body: { username: 'tester' },
    };

    interceptor
      .intercept(
        createContext(request),
        createNext(throwError(() => new Error('expected'))),
      )
      .subscribe({ error: () => undefined });

    expect(requestLog()).not.toContain('dummy-query-token');
    expect(String(logError.mock.calls[0][0])).not.toContain('raw-token');
    expect(requestLog()).toContain('access_token=*********');
  });

  it('does not serialize buffer payloads into multipart logs', () => {
    const request = {
      method: 'PUT',
      url: '/sekolah/school-a/pengaturan-umum',
      headers: {
        'content-type': 'multipart/form-data; boundary=dummy-boundary',
      },
      body: {
        logo: Buffer.from('dummy-binary-secret'),
      },
    };
    const next = createNext();

    interceptor.intercept(createContext(request), next).subscribe();

    expect(requestLog()).toContain('[Buffer]');
    expect(requestLog()).not.toContain('dummy-binary-secret');
    expect(next.handle).toHaveBeenCalledTimes(1);
  });

  it('keeps GET requests without a body operational', () => {
    const request = {
      method: 'GET',
      url: '/sekolah/school-a/pengaturan-umum',
      headers: {},
      body: undefined,
    };
    const next = createNext();
    const emitted: unknown[] = [];

    expect(() =>
      interceptor
        .intercept(createContext(request), next)
        .subscribe((value) => emitted.push(value)),
    ).not.toThrow();

    expect(next.handle).toHaveBeenCalledTimes(1);
    expect(emitted).toEqual([{ ok: true }]);
    expect(requestLog()).toContain('[RESPONSE] GET');
  });

  it('preserves the downstream error identity after logging it', () => {
    const downstreamError = Object.assign(new Error('domain failure'), {
      status: 422,
      code: 'DOMAIN_FAILURE',
    });
    const request = {
      method: 'PATCH',
      url: '/sekolah/school-a/pengaturan-umum',
      headers: { 'content-type': 'application/json' },
      body: { name: 'Sekolah Uji' },
    };
    const next = createNext(throwError(() => downstreamError));
    const receivedErrors: unknown[] = [];

    interceptor
      .intercept(createContext(request), next)
      .subscribe({ error: (error) => receivedErrors.push(error) });

    expect(next.handle).toHaveBeenCalledTimes(1);
    expect(receivedErrors).toEqual([downstreamError]);
    expect(String(logError.mock.calls[0][0])).toMatch(
      /422 - \d+ms - DOMAIN_FAILURE/,
    );
  });
});
