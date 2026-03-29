import { defineStore } from 'pinia';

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
    },
  }),

  actions: {
    setUuid(uuid: string) {
      this.uuid = uuid;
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
      };
    },
  },

  getters: {
    getPageMeta: (state) => state.pageMeta,
    getUuid: (state) => state.uuid,
  },
});
