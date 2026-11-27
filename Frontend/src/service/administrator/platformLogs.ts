import api from '@/service/api_administrator';

export type PlatformLogScope = 'school' | 'administrator';

export interface PlatformLog {
  id: number;
  scope: 'SCHOOL' | 'ADMINISTRATOR' | 'LEGACY';
  actorType: string;
  actorId: number | null;
  actorName: string | null;
  outcome: 'SUCCESS' | 'FAILED' | 'UNKNOWN';
  action: string;
  module: string | null;
  description: string | null;
  school: { id: number; uuid: string; name: string | null } | null;
  target: { type: string | null; id: string | null };
  requestId: string | null;
  ipAddress: string | null;
  metadata: unknown;
  createdAt: string;
}

export interface PlatformLogFilters {
  search?: string;
  sekolahId?: number | '';
  from?: string;
  until?: string;
  action?: string;
  module?: string;
  actor?: string;
  outcome?: string;
  page: number;
  limit: number;
}

export const platformLogsService = {
  async list(scope: PlatformLogScope, filters: PlatformLogFilters) {
    const resource = scope === 'school' ? 'school-logs' : 'administrator-logs';
    const response = await api.get(`/administrator/${resource}`, {
      params: Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== '' && value != null),
      ),
    });
    return response.data.data;
  },
  async detail(scope: PlatformLogScope, id: number) {
    const resource = scope === 'school' ? 'school-logs' : 'administrator-logs';
    const response = await api.get(`/administrator/${resource}/${id}`);
    return response.data.data as PlatformLog;
  },
  async schools(search?: string) {
    const response = await api.get('/administrator/school-logs/schools', {
      params: { search },
    });
    return response.data.data as Array<{
      id: number;
      uuid: string;
      name: string | null;
      kabupaten_kota: string | null;
    }>;
  },
};
