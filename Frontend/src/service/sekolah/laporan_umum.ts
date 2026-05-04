import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

export async function get_laporan_umum(start_date?: string, end_date?: string) {
  const sekolahStore = useSekolahStore();
  const token = localStorage.getItem('token-sekolah');
  
  const queryParams = new URLSearchParams();
  if (start_date) queryParams.append('start_date', start_date);
  if (end_date) queryParams.append('end_date', end_date);
  
  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';

  const response = await fetch(
    `${API_URL}/sekolah/${sekolahStore.uuid}/laporan-umum${queryString}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Gagal mengambil laporan umum');
  }

  return await response.json();
}
