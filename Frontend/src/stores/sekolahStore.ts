import { defineStore } from 'pinia';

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
  subheadline?: string;
  hero_image?: string;
  cta_primary?: { label: string; url: string };
  cta_secondary?: { label: string; url: string };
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

export interface SekolahMeta {
  hero?: SekolahMetaHero;
  stats?: SekolahMetaStat[];
  about?: SekolahMetaAbout;
  testimonials?: SekolahMetaTestimonials;
  contact?: SekolahMetaContact;
  footer?: SekolahMetaFooter;
  gurus?: SekolahMetaGuru[];
  facilities?: SekolahMetaFacility[];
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
  },
});
