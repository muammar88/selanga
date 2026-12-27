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
        // Mendapatkan UUID dari localStorage jika diperlukan (opsional tergantung endpoint)
        const uuid = localStorage.getItem('uuid');
        const refreshUrl = uuid 
          ? `${API_BASE_URL}/sekolah/${uuid}/auth/refresh` 
          : `${API_BASE_URL}/auth/refresh`;

        // Refresh token kini dikirim otomatis via cookie oleh browser
        await axios.post(refreshUrl, {}, { withCredentials: true });

        // Jalankan semua request yang tertunda
        const queuedRequests = failedRequestsQueue;
        failedRequestsQueue = [];
        queuedRequests.forEach(({ request, resolve, reject }) => {
          void api(request).then(resolve).catch(reject);
        });

        return api(originalRequest);
      } catch (refreshError) {
        const queuedRequests = failedRequestsQueue;
        failedRequestsQueue = [];
        queuedRequests.forEach(({ reject }) => reject(refreshError));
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
