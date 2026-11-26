import api from '@/service/api_sekolah';

export interface SppStudentProfile {
  id: number;
  name: string;
  nis: string | null;
  photo?: string | null;
  kelas: {
    name: string | null;
  } | null;
}

export interface SppBill {
  id: number;
  siswa_id: number;
  amount_billed: number | null;
  amount_paid: number;
  billing_month: string | null;
  billing_year: string | null;
  paid_at: string | null;
  siswa: {
    name: string;
    nis: string | null;
  };
  installment_info: {
    installment_number: string;
    description: string | null;
  } | null;
}

export interface SppStudentLookupResponse {
  message: string;
  data: {
    siswa: SppStudentProfile;
    list: SppBill[];
  };
}

export interface SppPaymentPayload {
  siswa_id: number;
  spp_siswa_ids: number[];
  payer_name: string;
  amount_paid: number;
  payment_method: string;
  exact_cash_payment?: boolean;
  note?: string;
}

export interface SppPaymentResponse {
  message: string;
  data: {
    invoice_id: number;
    invoice_number: string;
    total_billed: number;
    amount_paid: number;
    change_amount: number;
  };
}

export interface SppReceiptMonth {
  billing_month: string | null;
  billing_year: string | null;
  amount_billed: number | null;
}

export interface SppReceiptData {
  id: number;
  invoice_number: string;
  description: string | null;
  payer_name: string;
  payment_method: string;
  note: string | null;
  amount_paid: number;
  change_amount: number;
  total_billed: number;
  paid_at: string;
  sekolah: {
    name: string | null;
    alamat: string | null;
    kabupaten_kota: string | null;
  } | null;
  received_by: {
    name: string;
  } | null;
  siswa: {
    name: string;
    nis: string | null;
    kelas?: {
      name: string | null;
    } | null;
  } | null;
  months: SppReceiptMonth[];
  total_months: number;
}

export interface SppTransactionDetailResponse {
  message: string;
  data: SppReceiptData;
}

export const pembayaranSppService = {
  getTodayTransactions: async (search?: string) => {
    const response = await api.get('/pembayaran-spp/hari-ini', {
      params: { search },
    });
    return response.data;
  },

  findSiswaByNis: async (nis: string, signal?: AbortSignal) => {
    const response = await api.get<SppStudentLookupResponse>('/pembayaran-spp/siswa', {
      params: { nis },
      signal,
    });
    return response.data;
  },

  getTagihanSiswa: async (siswa_id: number) => {
    const response = await api.get(`/pembayaran-spp/tagihan-siswa/${siswa_id}`);
    return response.data;
  },

  processPayment: async (payload: SppPaymentPayload) => {
    const response = await api.post<SppPaymentResponse>('/pembayaran-spp/payment', payload);
    return response.data;
  },

  getDetailTransaction: async (id: number) => {
    const response = await api.get<SppTransactionDetailResponse>(`/pembayaran-spp/detail/${id}`);
    return response.data;
  },
};
