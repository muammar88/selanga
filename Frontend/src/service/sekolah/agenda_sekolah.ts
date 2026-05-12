import api from '@/service/api_sekolah';

export const agendaSekolahService = {
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/agenda', {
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
  create: async (data: any) => {
    try {
      const response = await api.post('/agenda', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.patch(`/agenda/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/agenda/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  disable: async (id: number) => {
    try {
      const response = await api.patch(`/agenda/${id}/disable`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  activate: async (id: number) => {
    try {
      const response = await api.patch(`/agenda/${id}/activate`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  end: async (id: number) => {
    try {
      const response = await api.patch(`/agenda/${id}/end`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getTags: async () => {
    try {
      const response = await api.get('/agenda/tags');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
