<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type { Navigation } from '@/types/navigation';
import { useSekolahStore } from '@/stores/sekolahStore';
import { get_main_data } from '@/service/sekolah';
import DasboardArea from './components/DashboardArea.vue';
//

const navigation = ref<Navigation>([]);

async function fetchData() {
  try {
    const response = await get_main_data();
    navigation.value = response.data;
  } catch (error) {
    const sekolahStore = useSekolahStore();
    localStorage.removeItem('token-sekolah');
    localStorage.removeItem('token-sekolah-refresh');
    window.location.href = `/sekolah/${sekolahStore.uuid}/login`;
  }
}

onMounted(async () => {
  await fetchData();
});
</script>
<template>
  <DasboardArea :navigation="navigation" />
</template>
