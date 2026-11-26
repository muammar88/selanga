import { createApiService } from './createApiService';
import { API_URL } from '@/config/config';

const api = createApiService({
  getTenantPath: (uuid) => `/pegawai/${uuid}`,
  getRefreshUrl: (uuid) => `${API_URL}/pegawai/${uuid}/auth/refresh`,
  onRefreshError: () => {
    window.location.href = '/login-pegawai';
  }
});

export default api;
