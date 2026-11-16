import { defineStore } from 'pinia';
import { getSchoolIconUrl } from '@/utils/schoolBranding';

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
      meta: {} as SekolahMeta,
    },
    domainChecked: false,
  }),

  actions: {
    setUuid(uuid: string) {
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

    clearPageMeta() {
      this.pageMeta = {
        theme: 'default',
        title: 'Selanga',
        description: 'Description',
        icon: 'favicon.ico',
        loginLink: '',
        logo: 'logo.webp',
        alt_logo: '',
        subscription_end_at: '',
        subscription_start_at: '',
        meta: {},
      };
    },
    adminPageMeta() {
      this.pageMeta = {
        theme: 'default',
        title: 'Selanga',
        description: 'Description',
        icon: 'favicon.ico',
        loginLink: '',
        logo: 'selanga.png',
        alt_logo: '',
        subscription_end_at: '',
        subscription_start_at: '',
        meta: {},
      };
    },
  },

  getters: {
    getPageMeta: (state) => state.pageMeta,
    getUuid: (state) => state.uuid,
    faviconUrl: (state) => getSchoolIconUrl(state.pageMeta.icon, '/favicon.ico'),
    iconUrl: (state) => getSchoolIconUrl(state.pageMeta.icon, '/favicon-32x32.png'),
  },
  persist: true,
});
