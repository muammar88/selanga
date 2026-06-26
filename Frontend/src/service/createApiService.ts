import axios, { AxiosInstance } from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

interface ApiServiceOptions {
  getRefreshUrl: (uuid: string) => string;
  onRefreshError?: () => void;
}

export function createApiService(options: ApiServiceOptions): AxiosInstance {
  const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  api.interceptors.request.use(
    (config) => {
      const sekolahStore = useSekolahStore();
      const uuid = sekolahStore.uuid;
      
      if (config.url && !config.url.startsWith('/sekolah/') && !config.url.startsWith('http') && uuid) {
        const separator = config.url.startsWith('/') ? '' : '/';
        config.url = `/sekolah/${uuid}${separator}${config.url}`;
      }
      return config;
    },
    (error) => Promise.reject(error),
  );

  let isRefreshing = false;
  let failedRequestsQueue: ((token: boolean) => void)[] = [];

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
          const refreshUrl = options.getRefreshUrl(sekolahStore.uuid);

          await axios.post(refreshUrl, {}, { withCredentials: true });

          failedRequestsQueue.forEach((cb) => cb(true));
          failedRequestsQueue = [];

          return api(originalRequest);
        } catch (refreshError) {
          console.error('Refresh token gagal, harap login ulang');
          if (options.onRefreshError) {
            options.onRefreshError();
          } else {
            localStorage.removeItem('uuid');
          }
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    },
  );

  return api;
}
