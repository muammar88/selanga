import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AxiosInstance } from 'axios';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

declare global {
  var __selangaAuthRefreshTestApiUrl: string | undefined;
}

vi.mock('@/config/config', () => ({
  get API_URL() {
    return globalThis.__selangaAuthRefreshTestApiUrl ?? '';
  },
}));

type CapturedRequest = {
  path: string;
  headers: Record<string, string | string[] | undefined>;
};

describe('shared auth refresh queues', () => {
  let server: Server;
  let adminSchoolApi: AxiosInstance;
  let memberApi: AxiosInstance;
  let requests: CapturedRequest[] = [];
  let alwaysUnauthorized = false;
  let refreshFails = false;
  let onlyFirstRefreshSucceeds = false;
  let refreshCount = 0;
  let refreshDelayMs = 0;

  beforeAll(async () => {
    server = createServer((request, response) => {
      request.resume();
      request.on('end', async () => {
        const path = request.url ?? '';
        requests.push({ path, headers: request.headers });
        const isRefresh =
          path.endsWith('/auth/refresh') || path.endsWith('/auth/member/refresh');
        if (isRefresh) refreshCount += 1;
        if (isRefresh && refreshDelayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, refreshDelayMs));
        }
        if (
          (alwaysUnauthorized && path.includes('/limited/')) ||
          (isRefresh && (refreshFails || (onlyFirstRefreshSucceeds && refreshCount > 1)))
        ) {
          response.writeHead(401, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin':
              request.headers.origin ?? 'http://localhost:3000',
            'Access-Control-Allow-Credentials': 'true',
          });
          response.end('{"message":"Unauthorized"}');
          return;
        }
        response.writeHead(200, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin':
            request.headers.origin ?? 'http://localhost:3000',
          'Access-Control-Allow-Credentials': 'true',
        });
        if (path.endsWith('/auth/member/refresh')) {
          response.end('{"access_token":"new-token"}');
          return;
        }
        response.end('{"data":{"saved":true}}');
      });
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address() as AddressInfo;
    globalThis.__selangaAuthRefreshTestApiUrl = `http://127.0.0.1:${address.port}`;

    adminSchoolApi = (await import('@/service/api_admin_sekolah')).default;
    memberApi = (await import('@/service/api_member')).default;
    adminSchoolApi.defaults.adapter = 'fetch';
    memberApi.defaults.adapter = 'fetch';
  });

  beforeEach(() => {
    requests = [];
    alwaysUnauthorized = false;
    refreshFails = false;
    onlyFirstRefreshSucceeds = false;
    refreshCount = 0;
    refreshDelayMs = 0;
    localStorage.clear();
    localStorage.setItem('uuid', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    localStorage.setItem('member_access_token', 'old-token');
    localStorage.setItem('member_refresh_token', 'refresh-token');
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('settles all queued admin-school requests when shared refresh fails', async () => {
    alwaysUnauthorized = true;
    refreshFails = true;
    refreshDelayMs = 30;

    const results = await Promise.allSettled([
      adminSchoolApi.get('/limited/one'),
      adminSchoolApi.get('/limited/two'),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect(refreshCount).toBe(1);
    expect(
      requests.filter((request) => request.path.includes('/limited/')),
    ).toHaveLength(2);
  });

  it('retries queued admin-school requests once without another refresh', async () => {
    alwaysUnauthorized = true;
    onlyFirstRefreshSucceeds = true;
    refreshDelayMs = 30;

    const results = await Promise.allSettled([
      adminSchoolApi.get('/limited/one'),
      adminSchoolApi.get('/limited/two'),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect(refreshCount).toBe(1);
    expect(
      requests.filter((request) => request.path.includes('/limited/')),
    ).toHaveLength(4);
  });

  it('settles all queued member requests when shared refresh fails', async () => {
    const originalLocation = Object.getOwnPropertyDescriptor(window, 'location')!;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { href: window.location.href },
    });
    alwaysUnauthorized = true;
    refreshFails = true;
    refreshDelayMs = 30;

    try {
      const results = await Promise.allSettled([
        memberApi.get('/limited/one'),
        memberApi.get('/limited/two'),
      ]);

      expect(results.map((result) => result.status)).toEqual([
        'rejected',
        'rejected',
      ]);
      expect(refreshCount).toBe(1);
      expect(localStorage.getItem('member_access_token')).toBeNull();
      expect(localStorage.getItem('member_refresh_token')).toBeNull();
      expect(window.location.href).toBe('/');
    } finally {
      Object.defineProperty(window, 'location', originalLocation);
    }
  });

  it('retries queued member requests once with the refreshed token', async () => {
    alwaysUnauthorized = true;
    onlyFirstRefreshSucceeds = true;
    refreshDelayMs = 30;

    const results = await Promise.allSettled([
      memberApi.get('/limited/one'),
      memberApi.get('/limited/two'),
    ]);

    const limitedRequests = requests.filter((request) =>
      request.path.includes('/limited/'),
    );
    expect(results.map((result) => result.status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect(refreshCount).toBe(1);
    expect(limitedRequests).toHaveLength(4);
    expect(
      limitedRequests.slice(2).map((request) => request.headers.authorization),
    ).toEqual(['Bearer new-token', 'Bearer new-token']);
  });
});
