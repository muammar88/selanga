import { createApiService } from './createApiService';
import { API_URL } from '@/config/config';

const api = createApiService({
  getRefreshUrl: (uuid) => `${API_URL}/sekolah/${uuid}/pegawai/refresh`,
  onRefreshError: () => {
    window.location.href = '/login-pegawai';
  }
});

export default api;
