import api from '@/service/api_sekolah';

export const ppdbService = {
  getAll: async (searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get('/ppdb', {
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
      const response = await api.get(`/ppdb/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/ppdb', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  activate: async (id: string) => {
    try {
      const response = await api.patch(`/ppdb/${id}/activate`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  deactivate: async (id: string) => {
    try {
      const response = await api.patch(`/ppdb/${id}/deactivate`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  activateAlur: async (id: string, alur_id: string) => {
    try {
      const response = await api.patch(`/ppdb/${id}/alur/${alur_id}/activate`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  update: async (id: string, data: any) => {
    try {
      const response = await api.put(`/ppdb/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  updateSyaratUmum: async (id: string, descriptions: string[]) => {
    try {
      const response = await api.put(`/ppdb/${id}/syarat-umum`, { descriptions });
      return response.data;
    } catch (error) {
      console.error('Failed to update syarat umum:', error);
      throw error;
    }
  },
  uploadSyaratPdf: async (id: number, file: File) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await api.post(`/ppdb/${id}/syarat-pdf`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to upload syarat pdf:', error);
      throw error;
    }
  },
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/ppdb/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
