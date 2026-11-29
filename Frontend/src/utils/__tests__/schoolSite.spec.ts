import { describe, expect, it } from 'vitest';
import {
  resolveSchoolSiteAddress,
  type SchoolSite,
} from '../schoolSite';

const site = (overrides: Partial<SchoolSite> = {}): SchoolSite => ({
  id: 1,
  name: 'Site Uji',
  url: null,
  ssl: null,
  ...overrides,
});

describe('resolveSchoolSiteAddress', () => {
  it('prefers a valid ssl address over url', () => {
    expect(
      resolveSchoolSiteAddress(
        site({
          ssl: ' https://secure.example.test/path?x=1#detail ',
          url: 'http://plain.example.test',
        }),
      ),
    ).toEqual({
      href: 'https://secure.example.test/path?x=1#detail',
      host: 'secure.example.test',
      status: 'available',
    });
  });

  it('falls back to valid HTTP when ssl is invalid or empty', () => {
    expect(
      resolveSchoolSiteAddress(
        site({
          ssl: 'not a url',
          url: 'http://school.local:3000',
        }),
      ),
    ).toEqual({
      href: 'http://school.local:3000/',
      host: 'school.local:3000',
      status: 'available',
    });
  });

  it('preserves local ports, path, query, and hash', () => {
    expect(
      resolveSchoolSiteAddress(
        site({ url: 'http://localhost:5173/login?next=%2F#top' }),
      ),
    ).toEqual({
      href: 'http://localhost:5173/login?next=%2F#top',
      host: 'localhost:5173',
      status: 'available',
    });
  });

  it('reports missing when both addresses are empty', () => {
    expect(
      resolveSchoolSiteAddress(site({ ssl: '  ', url: null })),
    ).toEqual({
      href: null,
      host: null,
      status: 'missing',
    });
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,test',
    '/relative/path',
    'example.test',
    'https://user:pass@example.test',
    'file:///etc/passwd',
  ])('rejects unsafe or malformed candidate %s', (candidate) => {
    expect(
      resolveSchoolSiteAddress(site({ ssl: candidate, url: candidate })),
    ).toEqual({
      href: null,
      host: null,
      status: 'invalid',
    });
  });

  it('uses a safe fallback when ssl is unsafe but url is valid', () => {
    expect(
      resolveSchoolSiteAddress(
        site({
          ssl: 'javascript:alert(1)',
          url: 'https://fallback.example.test',
        }),
      ),
    ).toMatchObject({
      href: 'https://fallback.example.test/',
      status: 'available',
    });
  });

  it('handles missing Site data', () => {
    expect(resolveSchoolSiteAddress(null)).toEqual({
      href: null,
      host: null,
      status: 'missing',
    });
  });
});
