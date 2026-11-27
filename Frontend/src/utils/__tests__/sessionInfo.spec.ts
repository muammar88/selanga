import type { Navigation } from '@/types/navigation';
import {
  buildNavigationBreadcrumb,
  getSessionMessage,
  normalizeSessionRole,
} from '@/utils/sessionInfo';
import { describe, expect, it } from 'vitest';

const navigation: Navigation = [
  {
    id: 1,
    name: 'Dashboard',
    icon: 'dashboard',
    path: 'dashboard',
    tabs: [
      { id: 11, name: 'Ringkasan', path: 'ringkasan', icon: 'chart' },
      { id: 12, name: 'Dashboard', path: 'dashboard', icon: 'dashboard' },
    ],
    submenus: [],
  },
  {
    id: 2,
    name: 'Absensi',
    icon: 'calendar',
    path: 'absensi',
    tabs: [],
    submenus: [
      {
        id: 21,
        name: 'Absensi Pegawai',
        icon: 'users',
        path: 'absensi-pegawai',
        tabs: [
          { id: 22, name: 'Riwayat', path: 'riwayat', icon: 'history' },
        ],
      },
    ],
  },
];

describe('sessionInfo', () => {
  it('maps only supported session roles to their exact messages', () => {
    expect(getSessionMessage('admin')).toEqual({
      opening: 'Sesi administrator aktif.',
      detail: 'Seluruh aksi Anda pada panel ini tercatat dalam audit log sistem.',
    });
    expect(getSessionMessage('pegawai')).toEqual({
      opening: 'Sesi pegawai aktif.',
      detail: 'Selamat datang di panel pegawai. Silakan akses layanan sesuai hak akses Anda.',
    });
    expect(getSessionMessage('superadmin')).toEqual({
      opening: 'Informasi sesi belum tersedia.',
      detail: '',
    });
    expect(getSessionMessage(null)).toEqual({
      opening: 'Informasi sesi belum tersedia.',
      detail: '',
    });
  });

  it('normalizes only the server roles used by the school login', () => {
    expect(normalizeSessionRole(' ADMIN ')).toBe('admin');
    expect(normalizeSessionRole('pegawai')).toBe('pegawai');
    expect(normalizeSessionRole('administrator')).toBeNull();
    expect(normalizeSessionRole(undefined)).toBeNull();
  });

  it('builds menu, submenu, and active tab hierarchy', () => {
    expect(buildNavigationBreadcrumb(navigation, 'riwayat', 'Riwayat')).toEqual([
      { label: 'Absensi' },
      { label: 'Absensi Pegawai' },
      { label: 'Riwayat' },
    ]);
    expect(buildNavigationBreadcrumb(navigation, 'ringkasan', 'Ringkasan')).toEqual([
      { label: 'Dashboard' },
      { label: 'Ringkasan' },
    ]);
  });

  it('removes adjacent duplicate labels', () => {
    expect(buildNavigationBreadcrumb(navigation, 'dashboard', 'Dashboard')).toEqual([
      { label: 'Dashboard' },
    ]);
  });

  it('falls back to an active tab and hides an empty breadcrumb', () => {
    expect(buildNavigationBreadcrumb(navigation, 'tab-luar-navigasi', 'Laporan Baru')).toEqual([
      { label: 'Laporan Baru' },
    ]);
    expect(buildNavigationBreadcrumb([], '', '')).toEqual([]);
  });
});
