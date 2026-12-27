import axios, { type AxiosInstance } from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

interface ApiServiceOptions {
  getTenantPath?: (uuid: string) => string;
  getRefreshUrl: (uuid: string) => string;
  onRefreshError?: () => void;
}

export function createApiService(options: ApiServiceOptions): AxiosInstance {
  const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
  });

  api.interceptors.request.use(
    (config) => {
      const sekolahStore = useSekolahStore();
      const uuid = sekolahStore.uuid;
      const tenantPath = options.getTenantPath?.(uuid) ?? `/sekolah/${uuid}`;

      if (
        config.url &&
        !config.url.startsWith('/sekolah/') &&
        config.url !== tenantPath &&
        !config.url.startsWith(`${tenantPath}/`) &&
        !config.url.startsWith('http') &&
        uuid
      ) {
        const separator = config.url.startsWith('/') ? '' : '/';
        config.url = `${tenantPath}${separator}${config.url}`;
      }
      return config;
    },
    (error) => Promise.reject(error),
  );

  let isRefreshing = false;
  let failedRequestsQueue: {
    resolve: () => void;
    reject: (error: unknown) => void;
  }[] = [];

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
              resolve: () => resolve(api(originalRequest)),
              reject,
            });
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const sekolahStore = useSekolahStore();
          const refreshUrl = options.getRefreshUrl(sekolahStore.uuid);

          await axios.post(refreshUrl, {}, { withCredentials: true });

          const queuedRequests = failedRequestsQueue;
          failedRequestsQueue = [];
          queuedRequests.forEach((request) => request.resolve());

          return api(originalRequest);
        } catch (refreshError) {
          const queuedRequests = failedRequestsQueue;
          failedRequestsQueue = [];
          queuedRequests.forEach((request) => request.reject(refreshError));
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
