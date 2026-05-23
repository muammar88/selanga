import axios from 'axios';

// Gunakan variabel lingkungan dari .env
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

const API_BASE_URL = API_URL;
// Base URL API
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // WAJIB untuk mengirim HTTP-Only Cookie
  headers: {
    'Content-Type': 'application/json',
  },
});


// Interceptor untuk request: tambahkan /sekolah/{uuid} otomatis
api.interceptors.request.use(
  (config) => {
    const sekolahStore = useSekolahStore();
    const uuid = sekolahStore.uuid;
    
    // Hanya tambahkan prefix jika URL belum memiliki /sekolah/ dan bukan URL absolut
    if (config.url && !config.url.startsWith('/sekolah/') && !config.url.startsWith('http') && uuid) {
      const separator = config.url.startsWith('/') ? '' : '/';
      config.url = `/sekolah/${uuid}${separator}${config.url}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor untuk response: refresh token jika expired
let isRefreshing = false;
let failedRequestsQueue: any[] = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      (error.response?.status === 401 || error.response?.status === 403) &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedRequestsQueue.push((token: any) => {
            if (token) {
              resolve(api(originalRequest));
            } else {
              reject(error);
            }
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const sekolahStore = useSekolahStore();
        const refreshUrl = `${API_BASE_URL}/sekolah/${sekolahStore.uuid}/pegawai/refresh`;

        // Refresh token kini dikirim otomatis via cookie oleh browser
        await axios.post(refreshUrl, {}, { withCredentials: true });

        // Jalankan semua request yang tertunda
        failedRequestsQueue.forEach((cb) => cb(true));
        failedRequestsQueue = [];

        return api(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token gagal, harap login ulang');
        window.location.href = '/login-pegawai';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
