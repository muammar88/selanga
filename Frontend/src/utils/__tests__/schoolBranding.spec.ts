import { API_URL } from '@/config/config';
import {
  DEFAULT_SCHOOL_PRIMARY_COLOR,
  DEFAULT_SCHOOL_SECONDARY_COLOR,
  createSchoolThemeStyle,
  getSchoolColorContrast,
  getSchoolReadableTextColor,
  getSchoolIconUrl,
  getSchoolLogoUrl,
  mixSchoolColors,
  normalizeSchoolColor,
  resolveSchoolColors,
} from '@/utils/schoolBranding';
import { describe, expect, it } from 'vitest';

describe('school branding settings', () => {
  it('normalizes supported hex values and rejects arbitrary CSS colors', () => {
    expect(normalizeSchoolColor(' #abc ')).toBe('#AABBCC');
    expect(normalizeSchoolColor('#7c3aed')).toBe('#7C3AED');
    expect(normalizeSchoolColor('red')).toBeNull();
    expect(normalizeSchoolColor('url(javascript:alert(1))')).toBeNull();
  });

  it('uses stored color columns before legacy metadata colors', () => {
    const colors = resolveSchoolColors('#123456', '#abc', {
      primary: '#654321',
      secondary: '#fedcba',
    });

    expect(colors).toEqual({
      primary: '#123456',
      secondary: '#AABBCC',
    });
  });

  it('falls back to legacy metadata only when the stored color is absent or invalid', () => {
    expect(
      resolveSchoolColors('', null, {
        primary: '#345',
        secondary: '#abcdef',
      }),
    ).toEqual({
      primary: '#334455',
      secondary: '#ABCDEF',
    });

    expect(resolveSchoolColors('not-a-color', '')).toEqual({
      primary: DEFAULT_SCHOOL_PRIMARY_COLOR,
      secondary: DEFAULT_SCHOOL_SECONDARY_COLOR,
    });
  });

  it('resolves full backend logo paths without duplicating the public prefix', () => {
    expect(getSchoolLogoUrl('/public/sekolah/17/logo/logo.webp')).toBe(
      `${API_URL}/public/sekolah/17/logo/logo.webp`,
    );
  });

  it('resolves legacy logo names and external logos safely', () => {
    expect(getSchoolLogoUrl('legacy.webp')).toBe(`${API_URL}/public/sekolah/logo/legacy.webp`);
    expect(getSchoolLogoUrl('https://cdn.example.test/logo.png')).toBe(
      'https://cdn.example.test/logo.png',
    );
    expect(getSchoolLogoUrl('default.webp', '/fallback.png')).toBe('/fallback.png');
  });

  it('keeps icon prefix handling consistent with persisted full paths', () => {
    expect(getSchoolIconUrl('/public/sekolah/17/icon/icon.png')).toBe(
      `${API_URL}/public/sekolah/17/icon/icon.png`,
    );
    expect(getSchoolIconUrl('icon.png')).toBe(`${API_URL}/public/sekolah/icon/icon.png`);
  });

  it('creates a scoped dashboard palette with readable foregrounds', () => {
    const style = createSchoolThemeStyle(
      DEFAULT_SCHOOL_PRIMARY_COLOR,
      DEFAULT_SCHOOL_SECONDARY_COLOR,
    );

    expect(style['--school-primary']).toBe(DEFAULT_SCHOOL_PRIMARY_COLOR);
    expect(style['--school-secondary']).toBe(DEFAULT_SCHOOL_SECONDARY_COLOR);
    expect(style['--school-on-primary']).toBe(getSchoolReadableTextColor('#FFFFFF'));
    expect(style['--school-on-secondary']).toBe(getSchoolReadableTextColor('#0F2155'));
    expect(
      getSchoolColorContrast(style['--school-on-primary'], style['--school-primary']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-on-secondary'], style['--school-secondary']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-secondary-ink'], '#FFFFFF'),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-secondary-ink-dark'], '#111827'),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(
        style['--school-on-secondary'],
        style['--school-secondary-sidebar-start'],
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-on-secondary'], style['--school-secondary-hover']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-on-secondary'], style['--school-secondary-active']),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('derives readable accent colors without changing the saved palette', () => {
    const style = createSchoolThemeStyle('#ffffff', '#ffffff');

    expect(style['--school-primary']).toBe('#FFFFFF');
    expect(style['--school-secondary']).toBe('#FFFFFF');
    expect(
      getSchoolColorContrast(style['--school-secondary-ink'], '#FFFFFF'),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-secondary-ink-dark'], '#111827'),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(
        style['--school-on-secondary'],
        style['--school-secondary-sidebar-start'],
      ),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-on-secondary'], style['--school-secondary-hover']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(style['--school-on-secondary'], style['--school-secondary-active']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(mixSchoolColors('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });

  it.each(['#FFFFFF', '#777777', '#0F2155', '#000000'])(
    'chooses readable foreground text for %s',
    (background) => {
      expect(
        getSchoolColorContrast(getSchoolReadableTextColor(background), background),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('keeps hover and active contrast safe for a mid-tone secondary color', () => {
    const style = createSchoolThemeStyle('#FFFFFF', '#747474');
    const foreground = style['--school-on-secondary'];

    expect(
      getSchoolColorContrast(foreground, style['--school-secondary-hover']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getSchoolColorContrast(foreground, style['--school-secondary-active']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(style['--school-secondary-hover']).not.toBe('#747474');
    expect(style['--school-secondary-active']).not.toBe('#747474');
  });

  it('keeps both header gradient endpoints readable for a mid-tone primary', () => {
    const style = createSchoolThemeStyle('#747474', '#0F2155');
    const foreground = style['--school-on-primary'];

    expect(getSchoolColorContrast(foreground, style['--school-primary'])).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(
      getSchoolColorContrast(foreground, style['--school-primary-end']),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
