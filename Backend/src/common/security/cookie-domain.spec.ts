import { normalizeCookieDomain } from './cookie-domain';

describe('normalizeCookieDomain', () => {
  it.each([
    ['https://selanga.com', 'selanga.com'],
    ['https://demo.selanga.com/dashboard', 'selanga.com'],
    ['demo.selanga.com', 'selanga.com'],
    ['https://sekolah.sch.id/', 'sekolah.sch.id'],
    ['https://sub.sekolah.co.id', 'sekolah.co.id'],
    ['https://sman9abdya.local', 'sman9abdya.local'],
  ])('normalizes %s to %s', (value, expected) => {
    expect(normalizeCookieDomain(value)).toBe(expected);
  });

  it.each(['', null, undefined, 'http://localhost:5173', 'http://127.0.0.1', 'not a url'])(
    'returns an empty domain for %s',
    (value) => {
      expect(normalizeCookieDomain(value)).toBe('');
    },
  );
});
