import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AxiosInstance } from 'axios';
import { createPinia, setActivePinia } from 'pinia';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSekolahStore } from '@/stores/sekolahStore';

declare global {
  var __selangaTestApiUrl: string | undefined;
}

vi.mock('@/config/config', () => ({
  get API_URL() {
    return globalThis.__selangaTestApiUrl ?? '';
  },
}));

type CapturedRequest = {
  path: string;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
};

describe('createApiService transport', () => {
  let server: Server;
  let api: AxiosInstance;
  let employeeApi: AxiosInstance;
  let pegawaiService: typeof import('@/service/sekolah/pegawai').pegawaiService;
  let requests: CapturedRequest[] = [];
  let authenticatedRouteFails = false;
  let refreshFails = false;
  let onlyFirstRefreshSucceeds = false;
  let refreshCount = 0;
  let refreshDelayMs = 0;

  beforeAll(async () => {
    server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', async () => {
        requests.push({
          path: request.url ?? '',
          headers: request.headers,
          body: Buffer.concat(chunks),
        });
        const isRefresh = request.url?.endsWith('/auth/refresh') ?? false;
        if (isRefresh) refreshCount += 1;
        if (isRefresh && refreshDelayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, refreshDelayMs));
        }
        if (
          (authenticatedRouteFails && request.url?.includes('/limited/')) ||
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
          'Access-Control-Allow-Origin': request.headers.origin ?? 'http://localhost:3000',
          'Access-Control-Allow-Credentials': 'true',
        });
        response.end('{"data":{"saved":true}}');
      });
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address() as AddressInfo;
    globalThis.__selangaTestApiUrl = `http://127.0.0.1:${address.port}`;
    api = (await import('@/service/api_sekolah')).default;
    employeeApi = (await import('@/service/api_pegawai')).default;
    pegawaiService = (
      await import('@/service/sekolah/pegawai')
    ).pegawaiService;
  });

  beforeEach(() => {
    setActivePinia(createPinia());
    useSekolahStore().uuid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    requests = [];
    authenticatedRouteFails = false;
    refreshFails = false;
    onlyFirstRefreshSucceeds = false;
    refreshCount = 0;
    refreshDelayMs = 0;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('sends FormData as multipart with the browser boundary', async () => {
    api.defaults.adapter = 'fetch';
    const payload = new FormData();
    payload.append('name', 'Pegawai Uji');
    payload.append(
      'photo',
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'foto.png', {
        type: 'image/png',
      }),
    );

    await pegawaiService.create(payload);

    expect(requests).toHaveLength(1);
    const request = requests[0];
    const contentType = request.headers['content-type'];
    const body = request.body.toString('latin1');

    expect(request.path).toBe('/sekolah/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/pegawai');
    expect(contentType).toMatch(/^multipart\/form-data; boundary=.+/);
    expect(contentType).not.toBe('application/json');
    expect(body).toContain('name="name"');
    expect(body).toContain('Pegawai Uji');
    expect(body).toContain('name="photo"; filename="foto.png"');
    expect(body).toContain('Content-Type: image/png');
    expect(body).not.toContain('"photo":{}');
  });

  it('still sends ordinary objects as JSON', async () => {
    api.defaults.adapter = 'fetch';

    await pegawaiService.create({ name: 'Pegawai JSON' });

    expect(requests).toHaveLength(1);
    const request = requests[0];
    expect(request.headers['content-type']).toBe('application/json');
    expect(request.body.toString('utf8')).toBe('{"name":"Pegawai JSON"}');
  });

  it('keeps employee CRUD detail and options requests under the school namespace', async () => {
    api.defaults.adapter = 'fetch';
    await pegawaiService.getById('7');
    await pegawaiService.getOptions();
    expect(requests.map((request) => request.path)).toEqual([
      '/sekolah/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/pegawai/7',
      '/sekolah/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/pegawai/options',
    ]);
  });

  it('scopes self-service requests and session refresh to the employee namespace', async () => {
    employeeApi.defaults.adapter = 'fetch';
    await employeeApi.get('/profil');
    await employeeApi.get('/pegawai/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dashboard');
    authenticatedRouteFails = true;
    await expect(employeeApi.get('/limited/one')).rejects.toBeDefined();
    expect(requests.map((request) => request.path)).toEqual([
      '/pegawai/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/profil',
      '/pegawai/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dashboard',
      '/pegawai/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/limited/one',
      '/pegawai/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/auth/refresh',
      '/pegawai/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/limited/one',
    ]);
  });

  it('rejects every queued request when shared session refresh fails', async () => {
    authenticatedRouteFails = true;
    refreshFails = true;
    refreshDelayMs = 30;

    const results = await Promise.allSettled([
      api.get('/limited/one'),
      api.get('/limited/two'),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect(
      requests.filter((request) => request.path.includes('/limited/')),
    ).toHaveLength(2);
    expect(
      requests.filter((request) => request.path.endsWith('/auth/refresh')),
    ).toHaveLength(1);
  });

  it('retries queued requests once without starting a second refresh', async () => {
    authenticatedRouteFails = true;
    onlyFirstRefreshSucceeds = true;
    refreshDelayMs = 30;

    const results = await Promise.allSettled([
      api.get('/limited/one'),
      api.get('/limited/two'),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect(refreshCount).toBe(1);
    expect(
      requests.filter((request) => request.path.includes('/limited/')),
    ).toHaveLength(4);
    expect(
      requests.filter((request) => request.path.endsWith('/auth/refresh')),
    ).toHaveLength(1);
  });
});
