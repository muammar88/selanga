import apiAdmin from '@/service/api_administrator';
import apiSekolah from '@/service/api_sekolah';
import { defineStore } from 'pinia';

interface User {
  id: number;
  name: string;
  fullname?: string;
  username: string;
  role: string;
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    isLoading: false,
  }),
  actions: {
    async fetchUser(isAdministrator: boolean) {
      if (this.user) return; // Mencegah fetch berulang kali jika user sudah ada

      this.isLoading = true;
      try {
        let response;
        if (isAdministrator) {
          response = await apiAdmin.get('/update-profile/admin/me');
        } else {
          response = await apiSekolah.get('/update-profile/sekolah/me');
        }

        let userData = response.data.data || response.data;

        // Ambil role dari localStorage (set saat login) karena token di cookie tidak bisa dibaca JS
        const role = localStorage.getItem('user-role');
        if (role) {
          userData = { ...userData, role };
        }


        this.user = userData;
      } catch (error) {
        console.error('Gagal mengambil data user profil:', error);
      } finally {
        this.isLoading = false;
      }
    },

    // Fungsi khusus kalo ingin reset (saat logout)
    clearUser() {
      this.user = null;
    },
  },
});
