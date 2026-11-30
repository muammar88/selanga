import { ForbiddenException } from '@nestjs/common';
import { of } from 'rxjs';
import { SchoolDashboardRoleInterceptor } from './school-dashboard-role.interceptor';

function context(
  method: string,
  url: string,
  role?: 'admin' | 'pegawai',
  authenticatedWithoutRole = false,
) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        originalUrl: url,
        url,
        user: role
          ? { role }
          : authenticatedWithoutRole
            ? { id: 1, username: 'platform-admin' }
            : undefined,
      }),
    }),
  } as any;
}

describe('SchoolDashboardRoleInterceptor', () => {
  const interceptor = new SchoolDashboardRoleInterceptor();
  const next = { handle: () => of('ok') };

  it('allows school admin mutations', () => {
    expect(
      interceptor.intercept(
        context('POST', '/sekolah/a/siswa', 'admin'),
        next,
      ),
    ).toBeDefined();
  });

  it('rejects employee access to school dashboard routes', () => {
    expect(() =>
      interceptor.intercept(
        context('GET', '/sekolah/a/siswa', 'pegawai'),
        next,
      ),
    ).toThrow(ForbiddenException);
  });

  it('rejects case variants of the dashboard namespace', () => {
    expect(() =>
      interceptor.intercept(
        context('GET', '/SEKOLAH/a/siswa', 'pegawai'),
        next,
      ),
    ).toThrow(ForbiddenException);
  });

  it('keeps employee-specific namespace available', () => {
    expect(
      interceptor.intercept(
        context('GET', '/pegawai/a/absensi/hari-ini', 'pegawai'),
        next,
      ),
    ).toBeDefined();
  });

  it('allows platform administrators whose JWT does not use a school role', () => {
    expect(
      interceptor.intercept(
        context('PUT', '/sekolah/12/app-builds/config', undefined, true),
        next,
      ),
    ).toBeDefined();
  });

  it('does not block public unauthenticated submissions', () => {
    expect(
      interceptor.intercept(
        context('POST', '/sekolah/a/public/ppdb/register'),
        next,
      ),
    ).toBeDefined();
  });
});
