import axios from 'axios';

// Gunakan variabel lingkungan dari .env
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

const API_BASE_URL = API_URL;
// Base URL API
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Fungsi untuk mengambil token dari localStorage
const getAccessToken = () => localStorage.getItem('token-sekolah');
const getRefreshToken = () => localStorage.getItem('token-sekolah-refresh');

// Tambahkan interceptor untuk menyisipkan token di setiap request
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // 🔥 AMBIL UUID DARI PINIA DI SINI
    const sekolahStore = useSekolahStore();

    if (sekolahStore.uuid) {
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
              originalRequest.headers.Authorization = `Bearer ${token}`;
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
        const refreshToken = getRefreshToken();
        if (!refreshToken) throw new Error('No refresh token available');

        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refresh_token: refreshToken,
        });

        const newAccessToken = response.data.data.access_token;
        const newRefreshToken = response.data.data.refresh_token;

        console.log('-----');
        console.log(newAccessToken);
        console.log(newRefreshToken);
        console.log('-----');

        localStorage.setItem('token-sekolah', newAccessToken);
        localStorage.setItem('token-sekolah-refresh', newRefreshToken);
        // localStorage.setItem('token-sekolah', response.data.data.access_token);
        // localStorage.setItem('token-sekolah-refresh', response.data.data.refresh_token);
        // localStorage.setItem('token-sekolah', response.data.data.access_token);
        // localStorage.setItem('token-sekolah-refresh', response.data.data.refresh_token);

        // Jalankan semua request yang tertunda
        failedRequestsQueue.forEach((cb) => cb(newAccessToken));
        failedRequestsQueue = [];

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // 🔥 AMBIL UUID DARI PINIA DI SINI
        const sekolahStore = useSekolahStore();
        console.error('Refresh token gagal, harap login ulang');
        // localStorage.removeItem('token-sekolah');
        // localStorage.removeItem('token-sekolah-refresh');
        // window.location.href = `/sekolah/${sekolahStore.uuid}/login`;
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
