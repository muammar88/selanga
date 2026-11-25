import {
  applyPengaturanUmumResponse,
  buildPengaturanUmumFormData,
  createPengaturanUmumForm,
  normalizePengaturanUmumColors,
  resetPengaturanUmumColors,
} from '../pengaturanUmum.utils';
import {
  DEFAULT_SCHOOL_PRIMARY_COLOR,
  DEFAULT_SCHOOL_SECONDARY_COLOR,
} from '@/utils/schoolBranding';
import { describe, expect, it } from 'vitest';

describe('Pengaturan Umum form mapping', () => {
  it('reads stored colors from columns before legacy meta colors', () => {
    const form = createPengaturanUmumForm();
    applyPengaturanUmumResponse(form, {
      primary_color: '#112233',
      secondary_color: '#445566',
      meta: { colors: { primary: '#abcdef', secondary: '#fedcba' } },
    });

    expect(form.primary_color).toBe('#112233');
    expect(form.secondary_color).toBe('#445566');
  });

  it('keeps saved colors and preview assets after a server round trip', () => {
    const form = createPengaturanUmumForm();
    applyPengaturanUmumResponse(form, {
      name: 'Sekolah Uji',
      primary_color: '#123456',
      secondary_color: '#654321',
      meta: { colors: { primary: '#000000' } },
      logo: '/public/sekolah/17/logo/logo.webp',
      icon: '/public/sekolah/17/icon/icon.png',
      attendance_radius: 0,
    });

    form.primary_color = '#7C3AED';
    form.secondary_color = '#0F766E';
    form.latitude = '0';
    form.longitude = '-0.25';
    const payload = buildPengaturanUmumFormData(form);

    expect(payload.get('primary_color')).toBe('#7C3AED');
    expect(payload.get('secondary_color')).toBe('#0F766E');
    expect(payload.get('latitude')).toBe('0');
    expect(payload.get('longitude')).toBe('-0.25');
    expect(payload.get('attendance_radius')).toBe('0');

    const saved = applyPengaturanUmumResponse(form, {
      name: 'Sekolah Uji',
      primary_color: '#7C3AED',
      secondary_color: '#0F766E',
      logo: '/public/sekolah/17/logo/baru.webp',
      icon: '/public/sekolah/17/icon/icon.png',
      latitude: 0,
      longitude: -0.25,
      attendance_radius: 0,
    });
    const reloaded = applyPengaturanUmumResponse(form, {
      name: 'Sekolah Uji',
      primary_color: '#7C3AED',
      secondary_color: '#0F766E',
      logo: '/public/sekolah/17/logo/baru.webp',
      icon: '/public/sekolah/17/icon/icon.png',
      latitude: 0,
      longitude: -0.25,
      attendance_radius: 0,
    });

    expect(saved.currentLogo).toBe(reloaded.currentLogo);
    expect(form.primary_color).toBe('#7C3AED');
    expect(form.secondary_color).toBe('#0F766E');
    expect(form.latitude).toBe('0');
    expect(form.attendance_radius).toBe('0');
    expect(reloaded.currentLogo).toContain('/public/sekolah/17/logo/baru.webp');
  });

  it('omits blank replacement tokens and sends nonempty replacements', () => {
    const form = createPengaturanUmumForm();
    form.access_token = '';
    form.refresh_token = '';

    let payload = buildPengaturanUmumFormData(form);
    expect(payload.has('access_token')).toBe(false);
    expect(payload.has('refresh_token')).toBe(false);

    form.access_token = 'dummy-access-new';
    form.refresh_token = 'dummy-refresh-new';
    payload = buildPengaturanUmumFormData(form);
    expect(payload.get('access_token')).toBe('dummy-access-new');
    expect(payload.get('refresh_token')).toBe('dummy-refresh-new');
  });

  it('clears token drafts while keeping server-side presence indicators', () => {
    const form = createPengaturanUmumForm();
    form.access_token = 'dummy-access-draft';
    form.refresh_token = 'dummy-refresh-draft';

    const applied = applyPengaturanUmumResponse(form, {
      has_access_token: true,
      has_refresh_token: false,
    });

    expect(form.access_token).toBe('');
    expect(form.refresh_token).toBe('');
    expect(applied.hasAccessToken).toBe(true);
    expect(applied.hasRefreshToken).toBe(false);
  });

  it('uses legacy metadata only when the stored color is invalid', () => {
    const form = createPengaturanUmumForm();
    applyPengaturanUmumResponse(form, {
      primary_color: '',
      secondary_color: 'invalid',
      meta: { colors: { primary: '#123', secondary: '#abcdef' } },
    });

    expect(form.primary_color).toBe('#112233');
    expect(form.secondary_color).toBe('#ABCDEF');
  });

  it('normalizes both colors before they are sent to the server', () => {
    expect(normalizePengaturanUmumColors(' #abc ', '#0f766e')).toEqual({
      primary_color: '#AABBCC',
      secondary_color: '#0F766E',
      errors: {},
    });
  });

  it('rejects invalid form colors instead of replacing them with defaults', () => {
    const normalized = normalizePengaturanUmumColors('', 'not-a-color');

    expect(normalized.primary_color).toBe('');
    expect(normalized.secondary_color).toBe('');
    expect(normalized.errors).toEqual({
      primary_color: 'Warna utama harus berupa kode hex, misalnya #FFFFFF.',
      secondary_color: 'Warna sekunder harus berupa kode hex, misalnya #0F2155.',
    });
  });

  it('resets only the two color drafts to the shared defaults', () => {
    const form = createPengaturanUmumForm();
    form.name = 'Sekolah Uji';
    form.logo = 'logo.webp';
    form.primary_color = '#7C3AED';
    form.secondary_color = '#0F766E';

    resetPengaturanUmumColors(form);

    expect(form.primary_color).toBe(DEFAULT_SCHOOL_PRIMARY_COLOR);
    expect(form.secondary_color).toBe(DEFAULT_SCHOOL_SECONDARY_COLOR);
    expect(form.name).toBe('Sekolah Uji');
    expect(form.logo).toBe('logo.webp');
  });
});
