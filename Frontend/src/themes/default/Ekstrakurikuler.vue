<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSekolahStore } from '@/stores/sekolahStore';
import { LandingService } from '@/service/public/landing';

const sekolahStore = useSekolahStore();
const landingData = ref<any>(null);
const isLoading = ref(true);

onMounted(async () => {
  try {
    const res = await LandingService.getLandingData(sekolahStore.uuid);
    landingData.value = res.data;
  } catch (err) {
    console.error(err);
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <div class="p-8 text-center">
    <h1 class="text-2xl font-bold mb-4">Ekstrakurikuler</h1>
    <div v-if="isLoading">Memuat...</div>
    <div v-else-if="landingData?.ekstrakurikuler?.length">
      <div v-for="e in landingData.ekstrakurikuler" :key="e.id" class="mb-4 p-4 border rounded">
        <h2 class="text-xl font-semibold">{{ e.name }}</h2>
        <p>{{ e.description }}</p>
      </div>
    </div>
    <div v-else>Belum ada data ekstrakurikuler.</div>
    <router-link to="/" class="text-blue-500 mt-4 inline-block">Kembali ke Beranda</router-link>
  </div>
</template>
