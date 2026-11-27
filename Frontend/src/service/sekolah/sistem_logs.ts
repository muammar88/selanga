import api from '@/service/api_sekolah';

export const sistemLogsService = {
  getAll: async (
    searchQuery?: string,
    limit?: number,
    page?: number,
    filters: Record<string, unknown> = {},
  ) => {
    try {
      const response = await api.get('/logs', {
        params: {
          search: searchQuery,
          limit,
          page,
          ...filters,
        },
      });
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
  getById: async (id: number) => {
    const response = await api.get(`/logs/${id}`);
    return response.data.data;
  },
};
