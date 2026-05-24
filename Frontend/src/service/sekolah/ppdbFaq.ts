import api from '@/service/api_sekolah';

export const ppdbFaqService = {
  getAll: (uuid: string) => {
    return api.get('/ppdb/faq');
  },
  
  create: (uuid: string, payload: { question: string; answer: string; is_open?: boolean }) => {
    return api.post('/ppdb/faq', payload);
  },
  
  update: (uuid: string, id: number, payload: { question?: string; answer?: string; is_open?: boolean }) => {
    return api.put(`/ppdb/faq/${id}`, payload);
  },
  
  delete: (uuid: string, id: number) => {
    return api.delete(`/ppdb/faq/${id}`);
  }
};
