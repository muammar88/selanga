import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  getApiErrorMessage,
  normalizeJenisAbsensiUmumName,
} from '../jenis-absensi-umum.utils';

describe('Jenis absensi umum UI utilities', () => {
  it('normalizes repeated whitespace for display and submit', () => {
    expect(normalizeJenisAbsensiUmumName('  Upacara   Senin ')).toBe('Upacara Senin');
  });

  it('escapes untrusted names before the HTML confirmation component', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">&')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;',
    );
  });

  it('extracts safe server messages without requiring an Axios import', () => {
    expect(
      getApiErrorMessage({ response: { data: { message: 'Nama sudah digunakan' } } }, 'fallback'),
    ).toBe('Nama sudah digunakan');
    expect(
      getApiErrorMessage({ response: { data: { message: ['Input salah'] } } }, 'fallback'),
    ).toBe('Input salah');
    expect(getApiErrorMessage(new Error('network'), 'fallback')).toBe('fallback');
  });
});
