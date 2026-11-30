import { BadRequestException } from '@nestjs/common';
import { of } from 'rxjs';
import { PaginationBoundsInterceptor } from './pagination-bounds.interceptor';

describe('PaginationBoundsInterceptor', () => {
  const interceptor = new PaginationBoundsInterceptor();
  const next = { handle: jest.fn(() => of('ok')) };

  const context = (method: string, query: Record<string, unknown>) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ method, query }),
      }),
    }) as any;

  beforeEach(() => {
    next.handle.mockClear();
  });

  it('allows bounded pagination', () => {
    expect(
      interceptor.intercept(
        context('GET', { page: '2', limit: '100', cursor: '9' }),
        next,
      ),
    ).toBeDefined();
    expect(next.handle).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['limit', '101'],
    ['limit', '0'],
    ['limit', '10x'],
    ['page', '-1'],
    ['cursor', '1.5'],
    ['cursor', '-1'],
  ])('rejects invalid %s=%s', (field, value) => {
    expect(() =>
      interceptor.intercept(context('GET', { [field]: value }), next),
    ).toThrow(BadRequestException);
    expect(next.handle).not.toHaveBeenCalled();
  });

  it('allows the initial zero cursor used by APK build log polling', () => {
    expect(
      interceptor.intercept(context('GET', { cursor: '0', limit: '100' }), next),
    ).toBeDefined();
    expect(next.handle).toHaveBeenCalledTimes(1);
  });

  it('does not reinterpret pagination-looking fields in mutation bodies', () => {
    expect(
      interceptor.intercept(context('POST', { limit: '9999' }), next),
    ).toBeDefined();
    expect(next.handle).toHaveBeenCalledTimes(1);
  });
});
