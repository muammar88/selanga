<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useSekolahStore } from '@/stores/sekolahStore';
import { PengumumanService } from '@/service/public/pengumuman';
import DetailPengumumanContent from './components/Pengumuman/DetailPengumumanContent.vue';

const route = useRoute();
const sekolahStore = useSekolahStore();
const uuid = sekolahStore.uuid;
const id = route.params.slug; // Dalam router kita, params.slug digunakan untuk ID pengumuman

const pengumuman = ref<any>(null);
const isLoading = ref(true);

const fetchDetail = async () => {
  isLoading.value = true;
  try {
    const response = await PengumumanService.getDetail(uuid, id as string);
    pengumuman.value = response.data;
  } catch (error) {
    console.error('Failed to fetch pengumuman detail:', error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchDetail();
});
</script>

<template>
  <div v-if="isLoading" class="min-h-screen flex items-center justify-center">
    <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
  <div v-else-if="pengumuman">
    <DetailPengumumanContent :pengumuman="pengumuman" />
  </div>
  <div v-else class="min-h-screen flex flex-col items-center justify-center text-muted">
    <i class="ti ti-search-off text-5xl mb-4 opacity-20"></i>
    <p>Pengumuman tidak ditemukan.</p>
    <router-link to="/pengumuman" class="mt-4 text-primary font-semibold">Kembali ke Daftar</router-link>
  </div>
</template>

<style scoped>
.border-primary {
  border-color: #1a7abf;
}
</style>
