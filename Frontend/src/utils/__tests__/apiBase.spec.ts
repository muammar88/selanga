import { afterEach, describe, expect, it, vi } from 'vitest';
import { getApiBaseUrl } from '../apiBase';
import { getApiBaseUrl as legacyHelper } from '@/helper/apiBase';

const originalLocation = Object.getOwnPropertyDescriptor(window, 'location')!;
afterEach(() => { Object.defineProperty(window, 'location', originalLocation); vi.resetModules(); });

describe('same origin API', () => {
  it.each([
    'https://selanga.com',
    'https://demo.selanga.com',
    'https://sekolah.sch.id',
    'http://localhost:5173',
    'http://192.168.1.4:5173',
  ])('preserves the exact frontend origin %s', async (origin) => {
    Object.defineProperty(window, 'location', { configurable: true, value: new URL(`${origin}/dashboard`) });
    expect(getApiBaseUrl()).toBe(`${origin}/api`);
    expect(legacyHelper()).toBe(`${origin}/api`);
    const { API_URL, resolveApiMediaUrl } = await import('@/config/config');
    expect(API_URL).toBe(`${origin}/api`);
    expect(resolveApiMediaUrl('/public/sekolah/logo.png')).toBe(`${origin}/api/public/sekolah/logo.png`);
  });
});
