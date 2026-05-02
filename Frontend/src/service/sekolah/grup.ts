import api from '@/service/api_sekolah';

export const grupService = {
  // GET ALL
  getAll: async ( searchQuery?: string, limit?: number, page?: number) => {
    try {
      const response = await api.get(`/grup`, 
        {
          params: {
            search: searchQuery,
            limit,
            page,
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // GET BY ID
  getById: async ( id: string | number) => {
    try {
      const response = await api.get(`/grup/${id}`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // CREATE
  create: async ( data: any) => {
    try {
      const response = await api.post(
        `/grup`,
        data
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE
  update: async ( id: string | number, data: any) => {
    try {
      const response = await api.put(
        `/grup/${id}`,
        data
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // DELETE
  delete: async ( id: string | number) => {
    try {
      const response = await api.delete(
        `/grup/${id}`
      );
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // GET MENUS FOR ACCESS
  getMenus: async () => {
    try {
      const response = await api.get(`/grup/menus`);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
