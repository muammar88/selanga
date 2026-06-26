import { createApiService } from './createApiService';
import { API_URL } from '@/config/config';

const api = createApiService({
  getRefreshUrl: (uuid) => uuid ? `${API_URL}/sekolah/${uuid}/auth/refresh` : `${API_URL}/auth/refresh`,
  onRefreshError: () => {
    localStorage.removeItem('uuid');
  }
});

export default api;
