import api from '@/service/api_sekolah';

export interface TahunAjaran {
  id: number;
  name: string | null;
  start_date: string;
  end_date: string;
  active: boolean;
  is_current?: boolean;
}

export interface TahunAjaranOption extends TahunAjaran {
  is_current: boolean;
}

export interface TahunAjaranPayload {
  name: string;
  start_date: string;
  end_date: string;
  active?: boolean;
}

export interface TahunAjaranOptionsResponse {
  data: {
    list: TahunAjaranOption[];
    current_count: number;
  };
}

export const tahunAjaranService = {
  getAll: async (search?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/tahun-ajaran', {
        params: {
          search,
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
  getAllOption: async (): Promise<TahunAjaranOptionsResponse> => {
    try {
      const response = await api.get('/tahun-ajaran/options');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getById: async (id: string) => {
    try {
      const response = await api.get(`/tahun-ajaran/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  create: async (data: TahunAjaranPayload) => {
    try {
      const response = await api.post('/tahun-ajaran', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  update: async (id: string, data: Partial<TahunAjaranPayload>) => {
    try {
      const response = await api.put(`/tahun-ajaran/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/tahun-ajaran/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
