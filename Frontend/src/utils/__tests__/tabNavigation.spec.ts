import { findInitialTabGroup, findNavigationLocation } from '@/utils/tabNavigation';
import type { Navigation } from '@/types/navigation';
import { describe, expect, it } from 'vitest';

const navigation: Navigation = [
  {
    id: 1,
    name: 'Dashboard',
    icon: 'chart-pie',
    path: 'dashboard',
    tabs: [
      { id: 1, name: 'Ringkasan', path: 'ringkasan', icon: 'chart-pie' },
      { id: 2, name: 'Pembayaran', path: 'pembayaran_spp', icon: 'moneybag-plus' },
    ],
    submenus: [],
  },
  {
    id: 2,
    name: 'Siswa',
    icon: 'school',
    path: 'siswa',
    tabs: [],
    submenus: [
      {
        id: 21,
        name: 'Daftar Siswa',
        icon: 'id',
        path: 'daftar_siswa',
        tabs: [
          { id: 10, name: 'Siswa', path: 'daftar_siswa', icon: 'id-badge-2' },
          { id: 11, name: 'Kelas', path: 'daftar_kelas', icon: 'chalkboard' },
        ],
      },
    ],
  },
];

describe('tab navigation resolution', () => {
  it('selects the first direct tab group as the navigation default', () => {
    expect(findInitialTabGroup(navigation)?.map((tab) => tab.path)).toEqual([
      'ringkasan',
      'pembayaran_spp',
    ]);
  });

  it('falls back to the first submenu with tabs', () => {
    const onlySubmenus = navigation.slice(1);

    expect(findInitialTabGroup(onlySubmenus)?.map((tab) => tab.path)).toEqual([
      'daftar_siswa',
      'daftar_kelas',
    ]);
  });

  it('returns the menu, submenu, and complete group for an active path', () => {
    const location = findNavigationLocation(navigation, 'daftar_kelas');

    expect(location?.menu.id).toBe(2);
    expect(location?.submenu?.id).toBe(21);
    expect(location?.tabs.map((tab) => tab.path)).toEqual(['daftar_siswa', 'daftar_kelas']);
  });

  it('returns null safely for empty or unknown navigation paths', () => {
    expect(findNavigationLocation([], 'daftar_siswa')).toBeNull();
    expect(findNavigationLocation(navigation, 'tidak_ada')).toBeNull();
    expect(findInitialTabGroup([])).toBeNull();
  });
});
