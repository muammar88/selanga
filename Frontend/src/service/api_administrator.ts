import axios from 'axios';

// Gunakan variabel lingkungan dari .env
import { API_URL } from '@/config/config';

const API_BASE_URL = API_URL;
// Base URL API
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // WAJIB untuk mengirim HTTP-Only Cookie
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor untuk response: refresh token jika expired
let isRefreshing = false;
let failedRequestsQueue: Array<{
  request: any;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}> = [];

const authPathsWithoutRefresh = [
  '/auth/login',
  '/auth/2fa/verify',
  '/auth/2fa/challenge/cancel',
  '/auth/2fa/setup',
  '/auth/2fa/enable',
  '/auth/2fa/recovery/regenerate',
  '/auth/2fa/disable',
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.skipAuthRefresh &&
      !authPathsWithoutRefresh.some((path) =>
        String(originalRequest.url ?? '').includes(path),
      )
    ) {
      if (isRefreshing) {
        originalRequest._retry = true;
        return new Promise((resolve, reject) => {
          failedRequestsQueue.push({
            request: originalRequest,
            resolve,
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshUrl = `${API_BASE_URL}/auth/refresh`;

        // Refresh token kini dikirim otomatis via cookie oleh browser
        await axios.post(refreshUrl, {}, { withCredentials: true });

        // Jalankan semua request yang tertunda
        const queue = failedRequestsQueue;
        failedRequestsQueue = [];
        queue.forEach(({ request, resolve, reject }) => {
          void api(request).then(resolve).catch(reject);
        });

        return api(originalRequest);
      } catch (refreshError) {
        const queue = failedRequestsQueue;
        failedRequestsQueue = [];
        queue.forEach(({ reject }) => reject(refreshError));
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
