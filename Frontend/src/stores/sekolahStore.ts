import { defineStore } from 'pinia';
import {
  DEFAULT_SCHOOL_PRIMARY_COLOR,
  DEFAULT_SCHOOL_SECONDARY_COLOR,
  getSchoolIconUrl,
  resolveSchoolColors,
} from '@/utils/schoolBranding';

// --- Meta Types ---
export interface SekolahMetaStat {
  value: string;
  label: string;
}

export interface SekolahMetaHero {
  badge?: string;
  headline_prefix?: string;
  headline_accent?: string;
  headline_suffix?: string;
  hero_image?: string;
}

export interface SekolahMetaAbout {
  headline?: string;
  paragraphs?: string[];
}

export interface SekolahMetaTestimonial {
  name: string;
  role: string;
  content: string;
  img: string;
  dark: boolean;
}

export interface SekolahMetaTestimonials {
  section_title?: string;
  section_desc?: string;
  data?: SekolahMetaTestimonial[];
}

export interface SekolahMetaContact {
  address?: string;
  phone?: string;
  email?: string;
  hours?: string;
}

export interface SekolahMetaFooter {
  tagline?: string;
  copyright?: string;
  social?: { facebook?: string; instagram?: string; youtube?: string };
}

export interface SekolahMetaGuru {
  name: string;
  role: string;
  img: string;
}

export interface SekolahMetaFacility {
  name: string;
  img: string;
  span?: string;
}

export interface SekolahMetaPengumuman {
  icon?: string;
  title: string;
  content?: string;
  date?: string;
}

export interface SekolahMetaPrestasi {
  icon?: string;
  title: string;
  desc?: string;
  year?: string;
}

export interface SekolahMetaSosmed {
  name: string;
  handle?: string;
  url?: string;
  icon?: string;
  bgClass?: string;
  followers?: string;
}

export interface SekolahMetaEkskul {
  name: string;
  icon?: string;
}

export interface SekolahMeta {
  sidebar_building_image?: string | null;
  hero?: SekolahMetaHero;
  stats?: SekolahMetaStat[];
  about?: SekolahMetaAbout;
  testimonials?: SekolahMetaTestimonials;
  contact?: SekolahMetaContact;
  footer?: SekolahMetaFooter;
  gurus?: SekolahMetaGuru[];
  facilities?: SekolahMetaFacility[];
  pengumuman?: SekolahMetaPengumuman[];
  prestasi?: SekolahMetaPrestasi[];
  sosmed?: SekolahMetaSosmed[];
  ekstrakurikuler?: SekolahMetaEkskul[];
  custom_fields?: Record<string, string>;
}

export const useSekolahStore = defineStore('sekolah', {
  state: () => ({
    uuid: '' as string,
    pageMeta: {
      theme: 'default',
      title: 'Selanga',
      description: 'Description',
      icon: 'favicon.ico',
      tagline: '',
      loginLink: '',
      logo: 'default.webp',
      alt_logo: '',
      subscription_end_at: '',
      subscription_start_at: '',
      primary_color: DEFAULT_SCHOOL_PRIMARY_COLOR,
      secondary_color: DEFAULT_SCHOOL_SECONDARY_COLOR,
      meta: {} as SekolahMeta,
    },
    domainChecked: false,
  }),

  actions: {
    setUuid(uuid: string) {
      if (this.uuid && this.uuid !== uuid) {
        this.resetThemeColors();
        this.pageMeta.meta = {};
      }
      this.uuid = uuid;
    },
    setDomainChecked(val: boolean) {
      this.domainChecked = val;
    },
    setPageMeta(payload: Partial<typeof this.pageMeta>) {
      this.pageMeta = {
        ...this.pageMeta,
        ...payload,
      };
    },
    setThemeColors(
      primaryColor: unknown,
      secondaryColor: unknown,
      legacyColors?: { primary?: unknown; secondary?: unknown } | null,
    ) {
      const colors = resolveSchoolColors(primaryColor, secondaryColor, legacyColors);
      this.pageMeta.primary_color = colors.primary;
      this.pageMeta.secondary_color = colors.secondary;
      return colors;
    },
    resetThemeColors() {
      this.pageMeta.primary_color = DEFAULT_SCHOOL_PRIMARY_COLOR;
      this.pageMeta.secondary_color = DEFAULT_SCHOOL_SECONDARY_COLOR;
    },

    clearPageMeta() {
      this.pageMeta = {
        theme: 'default',
        title: 'Selanga',
        description: 'Description',
        icon: 'favicon.ico',
        tagline: '',
        loginLink: '',
        logo: 'logo.webp',
        alt_logo: '',
        subscription_end_at: '',
        subscription_start_at: '',
        primary_color: DEFAULT_SCHOOL_PRIMARY_COLOR,
        secondary_color: DEFAULT_SCHOOL_SECONDARY_COLOR,
        meta: {},
      };
    },
    adminPageMeta() {
      this.pageMeta = {
        theme: 'default',
        title: 'Selanga',
        description: 'Description',
        icon: 'favicon.ico',
        tagline: '',
        loginLink: '',
        logo: 'selanga.png',
        alt_logo: '',
        subscription_end_at: '',
        subscription_start_at: '',
        primary_color: DEFAULT_SCHOOL_PRIMARY_COLOR,
        secondary_color: DEFAULT_SCHOOL_SECONDARY_COLOR,
        meta: {},
      };
    },
  },

  getters: {
    getPageMeta: (state) => state.pageMeta,
    getUuid: (state) => state.uuid,
    getSchoolColors: (state) =>
      resolveSchoolColors(state.pageMeta.primary_color, state.pageMeta.secondary_color),
    faviconUrl: (state) => getSchoolIconUrl(state.pageMeta.icon, '/favicon.ico'),
    iconUrl: (state) => getSchoolIconUrl(state.pageMeta.icon, '/favicon-32x32.png'),
  },
  persist: true,
});
