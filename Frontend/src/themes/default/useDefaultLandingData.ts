import { LandingService } from '@/service/public/landing';
import { useSekolahStore } from '@/stores/sekolahStore';
import { onMounted, ref } from 'vue';
import type { DefaultThemeLandingData } from './themeData';
import { apiErrorMessage } from './themeData';

export function useDefaultLandingData() {
  const sekolahStore = useSekolahStore();
  const data = ref<DefaultThemeLandingData | null>(null);
  const isLoading = ref(true);
  const error = ref('');
  let activeRequest = 0;

  async function load() {
    const requestId = ++activeRequest;
    isLoading.value = true;
    error.value = '';

    try {
      const response = await LandingService.getLandingData(sekolahStore.uuid);
      if (requestId === activeRequest) {
        data.value = (response?.data ?? null) as DefaultThemeLandingData | null;
        if (!data.value) throw new Error('Data sekolah tidak tersedia.');
      }
    } catch (requestError) {
      if (requestId === activeRequest) {
        data.value = null;
        error.value = apiErrorMessage(
          requestError,
          'Informasi sekolah belum dapat dimuat. Periksa koneksi lalu coba lagi.',
        );
      }
    } finally {
      if (requestId === activeRequest) isLoading.value = false;
    }
  }

  onMounted(load);

  return { data, isLoading, error, load };
}
