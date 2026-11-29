import apiAdmin from '@/service/api_administrator';
import apiSekolah from '@/service/api_sekolah';
import { defineStore } from 'pinia';

interface User {
  id: number;
  name?: string;
  fullname?: string;
  username: string;
  role?: string;
  systemRole?: 'ADMINISTRATOR' | 'GROUP_USER';
  isActive?: boolean;
  groupId?: number | null;
  group?: {
    id: number;
    name: string;
    allowed_tab_paths?: string[];
    allowedTabPaths?: string[];
  } | null;
  effectiveTabPaths?: string[] | null;
  uuid?: string;
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    isLoading: false,
    requestGeneration: 0,
  }),
  actions: {
    async fetchUser(isAdministrator: boolean) {
      const generation = ++this.requestGeneration;
      this.user = null;
      this.isLoading = true;
      try {
        let response;
        if (isAdministrator) {
          response = await apiAdmin.get('/update-profile/admin/me');
        } else {
          response = await apiSekolah.get('/update-profile/sekolah/me');
        }

        if (generation !== this.requestGeneration) return;
        this.user = response.data.data || response.data;
      } catch (error) {
        console.error('Gagal mengambil data user profil:', error);
        if (generation === this.requestGeneration) {
          this.user = null;
        }
      } finally {
        if (generation === this.requestGeneration) {
          this.isLoading = false;
        }
      }
    },

    clearUser() {
      this.requestGeneration += 1;
      this.user = null;
      this.isLoading = false;
    },
  },
});
