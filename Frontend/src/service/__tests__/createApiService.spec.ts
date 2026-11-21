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
  let pegawaiService: typeof import('@/service/sekolah/pegawai').pegawaiService;
  let requests: CapturedRequest[] = [];

  beforeAll(async () => {
    server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', () => {
        requests.push({
          path: request.url ?? '',
          headers: request.headers,
          body: Buffer.concat(chunks),
        });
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
    pegawaiService = (
      await import('@/service/sekolah/pegawai')
    ).pegawaiService;
  });

  beforeEach(() => {
    setActivePinia(createPinia());
    useSekolahStore().uuid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    requests = [];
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
});
