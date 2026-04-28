import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

export async function get_ppdb_summary(ppdb_id?: number) {
  const sekolahStore = useSekolahStore();
  const token = localStorage.getItem('token-sekolah');
  const query = ppdb_id ? `?ppdb_id=${ppdb_id}` : '';
  
  const response = await fetch(
    `${API_URL}/sekolah/${sekolahStore.uuid}/laporan-ppdb/summary${query}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Gagal mengambil ringkasan laporan PPDB');
  }

  return await response.json();
}

export async function get_ppdb_periods() {
  const sekolahStore = useSekolahStore();
  const token = localStorage.getItem('token-sekolah');

  const response = await fetch(
    `${API_URL}/sekolah/${sekolahStore.uuid}/laporan-ppdb/periods`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Gagal mengambil data periode PPDB');
  }

  return await response.json();
}
