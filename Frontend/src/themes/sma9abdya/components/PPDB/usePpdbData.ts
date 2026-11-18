import { ref, computed } from 'vue';
import api from '@/service/api_sekolah';

const ppdbData = ref<any>(null);
const faqData = ref<any[]>([]);
const isLoading = ref(true);
const error = ref<string | null>(null);

export function usePpdbData() {
  const fetchData = async () => {
    if (ppdbData.value) return; // Already fetched

    isLoading.value = true;
    try {
      // interceptor di api_sekolah otomatis menambahkan /sekolah/:uuid
      const response = await api.get(`/public/ppdb/landing`);

      const isSuccess =
        response.data.success ||
        response.data.message === 'Success' ||
        response.data.message === 'success';

      if (isSuccess && response.data.data) {
        ppdbData.value = response.data.data.ppdb;
        faqData.value = response.data.data.faq;
      } else {
        error.value = response.data.message || 'Gagal mengambil data';
        ppdbData.value = null;
      }
    } catch (err: any) {
      error.value = err?.response?.data?.message || err?.message || 'Gagal memuat data PPDB';
      console.error('Failed to fetch PPDB data', err);
      ppdbData.value = null;
    } finally {
      isLoading.value = false;
    }
  };

  const isPpdbActive = computed(() => !!ppdbData.value);

  const isRegistrationOpen = computed(() => {
    if (!ppdbData.value) return false;

    const now = new Date();
    const start = new Date(ppdbData.value.start_date);
    const end = new Date(ppdbData.value.end_date);

    // Set time to end of day for end_date if it's just a date
    end.setHours(23, 59, 59, 999);

    return now >= start && now <= end;
  });

  const isRegistrationEnded = computed(() => {
    if (!ppdbData.value) return false;

    const now = new Date();
    const end = new Date(ppdbData.value.end_date);
    end.setHours(23, 59, 59, 999);

    return now > end;
  });

  const isRegistrationNotStarted = computed(() => {
    if (!ppdbData.value) return false;

    const now = new Date();
    const start = new Date(ppdbData.value.start_date);

    return now < start;
  });

  return {
    ppdbData,
    faqData,
    isLoading,
    error,
    fetchData,
    isPpdbActive,
    isRegistrationOpen,
    isRegistrationEnded,
    isRegistrationNotStarted,
  };
}
