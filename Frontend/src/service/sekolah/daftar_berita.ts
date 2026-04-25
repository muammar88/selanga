import api from '@/service/api_sekolah';

export const daftarBeritaService = {
  async getAll(search: string = '', limit: number = 10, page: number = 1) {
    const response = await api.get('/berita', {
      params: { search, limit, page },
    });
    return response.data;
  },

  async getById(id: number) {
    const response = await api.get(`/berita/detail/${id}`);
    return response.data;
  },

  async create(data: any) {
    const formData = new FormData();
    
    Object.keys(data).forEach(key => {
      if (key === 'tags') {
        formData.append(key, JSON.stringify(data[key]));
      } else if (key === 'thumbnail' && data[key] instanceof File) {
        formData.append(key, data[key]);
      } else if (data[key] !== null && data[key] !== undefined) {
        formData.append(key, data[key]);
      }
    });

    const response = await api.post('/berita', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async update(id: number, data: any) {
    const formData = new FormData();
    
    Object.keys(data).forEach(key => {
      if (key === 'tags') {
        formData.append(key, JSON.stringify(data[key]));
      } else if (key === 'thumbnail' && data[key] instanceof File) {
        formData.append(key, data[key]);
      } else if (data[key] !== null && data[key] !== undefined) {
        formData.append(key, data[key]);
      }
    });

    const response = await api.patch(`/berita/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async delete(id: number) {
    const response = await api.delete(`/berita/${id}`);
    return response.data;
  },

  async getTags() {
    const response = await api.get('/berita/tags');
    return response.data;
  },
};
