import api from '@/service/api_administrator';

export interface SchoolDeletionJob {
  id: string;
  schoolId: number;
  schoolUuid: string;
  schoolName: string | null;
  status:
    | 'REQUESTED'
    | 'CANCELLING_BUILDS'
    | 'DELETING_DATABASE'
    | 'CLEANING_FILES'
    | 'RETRY'
    | 'COMPLETED';
  phase: string;
  attempt: number;
  error: string | null;
  createdAt: string;
  completedAt: string | null;
}

export const sekolahService = {
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/sekolah', {
        params: {
          search: searchQuery,
          limit,
          page,
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getById: async (id: string) => {
    try {
      const response = await api.get(`/sekolah/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/sekolah', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  update: async (id: string, data: any) => {
    try {
      const response = await api.put(`/sekolah/${id}`, data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  updateMeta: async (id: string, meta: Record<string, any>) => {
    try {
      const response = await api.put(`/sekolah/${id}/meta`, { meta });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  delete: async (id: string | number): Promise<SchoolDeletionJob> => {
    try {
      const response = await api.delete(`/sekolah/${id}`);
      return response.data?.data as SchoolDeletionJob;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getDeletionStatus: async (jobId: string): Promise<SchoolDeletionJob> => {
    try {
      const response = await api.get(`/sekolah/deletion-jobs/${jobId}`);
      return response.data?.data as SchoolDeletionJob;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  uploadMedia: async (sekolahId: number, field: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await api.post(`/media/${sekolahId}/upload?field=${field}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
