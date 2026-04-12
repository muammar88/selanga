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

        // --- INJEKSI ROLE DARI JWT TOKEN ---
        const tokenKey = isAdministrator ? 'token-administrator' : 'token-sekolah';
        const token = localStorage.getItem(tokenKey);

        if (token) {
          try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(
              window
                .atob(base64)
                .split('')
                .map(function (c) {
                  return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                })
                .join(''),
            );

            const decodedToken = JSON.parse(jsonPayload);

            if (decodedToken.role) {
              userData = { ...userData, role: decodedToken.role };
            } else if (isAdministrator) {
              userData = { ...userData, role: 'Super Admin' };
            }
          } catch (e) {
            console.error('Gagal decode JWT token untuk membaca Role', e);
          }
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
