import {
  DEFAULT_SCHOOL_PRIMARY_COLOR,
  DEFAULT_SCHOOL_SECONDARY_COLOR,
} from '@/utils/schoolBranding';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSekolahStore } from '../sekolahStore';

describe('sekolahStore dashboard theme', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('normalizes and exposes colors received from the dashboard', () => {
    const store = useSekolahStore();

    store.setThemeColors('#7c3aed', '#0f766e');

    expect(store.getSchoolColors).toEqual({
      primary: '#7C3AED',
      secondary: '#0F766E',
    });
  });

  it('falls back per field and resets both colors to the shared defaults', () => {
    const store = useSekolahStore();
    store.setThemeColors('#7C3AED', 'invalid');

    expect(store.getSchoolColors).toEqual({
      primary: '#7C3AED',
      secondary: DEFAULT_SCHOOL_SECONDARY_COLOR,
    });

    store.clearPageMeta();
    expect(store.pageMeta.primary_color).toBe(DEFAULT_SCHOOL_PRIMARY_COLOR);
    expect(store.pageMeta.secondary_color).toBe(DEFAULT_SCHOOL_SECONDARY_COLOR);
  });

  it('clears a previous school palette when the tenant changes', () => {
    const store = useSekolahStore();
    store.setUuid('school-a');
    store.setThemeColors('#7C3AED', '#0F766E');
    store.setPageMeta({
      meta: {
        sidebar_building_image: '/public/sekolah/17/sidebar_building_image/building-a.webp',
      },
    });

    store.setUuid('school-b');

    expect(store.getSchoolColors).toEqual({
      primary: DEFAULT_SCHOOL_PRIMARY_COLOR,
      secondary: DEFAULT_SCHOOL_SECONDARY_COLOR,
    });
    expect(store.pageMeta.meta).toEqual({});
  });

  it('restores the platform palette for the administrator area', () => {
    const store = useSekolahStore();
    store.setThemeColors('#7C3AED', '#0F766E');

    store.adminPageMeta();

    expect(store.getSchoolColors).toEqual({
      primary: DEFAULT_SCHOOL_PRIMARY_COLOR,
      secondary: DEFAULT_SCHOOL_SECONDARY_COLOR,
    });
  });
});
