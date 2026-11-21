import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';
import { of } from 'rxjs';
import { LoggingInterceptor } from './logging.interceptor';

describe('LoggingInterceptor', () => {
  it('masks nested setting secrets in request logs', () => {
    const interceptor = new LoggingInterceptor();
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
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
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ statusCode: 200 }),
      }),
    } as unknown as ExecutionContext;
    const next: CallHandler = { handle: () => of({}) };

    interceptor.intercept(context, next).subscribe();

    const serializedLog = String(log.mock.calls[0][0]);
    expect(serializedLog).not.toContain('dummy-access-token');
    expect(serializedLog).not.toContain('dummy-refresh-token');
    expect(serializedLog).toContain('Sekolah Uji');
    log.mockRestore();
  });
});
