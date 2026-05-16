import axios from 'axios';
import { API_URL } from '@/config/config';

export const StrukturService = {
  async getStruktur(sekolahUuid: string) {
    const res = await axios.get(`${API_URL}/public/struktur/${sekolahUuid}`);
    return res.data;
  },
};
