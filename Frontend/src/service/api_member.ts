import axios from 'axios';
import { API_URL } from '@/config/config';
const API_BASE_URL = API_URL;

// Base URL API
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Fungsi untuk mengambil token dari localStorage
const getAccessToken = () => localStorage.getItem('member_access_token');
const getRefreshToken = () => localStorage.getItem('member_refresh_token');

// Tambahkan interceptor untuk menyisipkan token di setiap request
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Interceptor untuk response: refresh token jika expired
let isRefreshing = false;
let failedRequestsQueue: Array<{
  request: any;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      (error.response?.status === 401 || error.response?.status === 403) &&
      !originalRequest._retry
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
        const refreshToken = getRefreshToken();
        if (!refreshToken) throw new Error('No refresh token available');

        const response = await axios.post(`${API_BASE_URL}/auth/member/refresh`, {
          refresh_token: refreshToken,
        });

        const newAccessToken = response.data.access_token;
        localStorage.setItem('member_access_token', newAccessToken);

        // Jalankan semua request yang tertunda
        const queuedRequests = failedRequestsQueue;
        failedRequestsQueue = [];
        queuedRequests.forEach(({ request, resolve, reject }) => {
          request.headers.Authorization = `Bearer ${newAccessToken}`;
          void api(request).then(resolve).catch(reject);
        });

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        const queuedRequests = failedRequestsQueue;
        failedRequestsQueue = [];
        queuedRequests.forEach(({ reject }) => reject(refreshError));
        console.error('Refresh token gagal, harap login ulang');
        localStorage.removeItem('member_access_token');
        localStorage.removeItem('member_refresh_token');
        window.location.href = '/';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;
