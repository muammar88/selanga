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

// Tambahkan interceptor untuk menyisipkan UUID di setiap request jika diperlukan
api.interceptors.request.use(
  (config) => {
    const sekolahStore = useSekolahStore();

    if (sekolahStore.uuid && !config.url?.startsWith('/sekolah/')) {
      config.url = `/sekolah/${sekolahStore.uuid}${config.url}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Interceptor untuk response: refresh token jika expired
let isRefreshing = false;
let failedRequestsQueue = [];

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
          failedRequestsQueue.push((token) => {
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
        const refreshUrl = sekolahStore.uuid 
          ? `${API_BASE_URL}/sekolah/${sekolahStore.uuid}/auth/refresh` 
          : `${API_BASE_URL}/auth/refresh`;

        // Refresh token kini dikirim otomatis via cookie oleh browser
        await axios.post(refreshUrl, {}, { withCredentials: true });

        // Jalankan semua request yang tertunda
        failedRequestsQueue.forEach((cb) => cb(true));
        failedRequestsQueue = [];

        return api(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token gagal, harap login ulang');
        localStorage.removeItem('uuid');
        // window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
