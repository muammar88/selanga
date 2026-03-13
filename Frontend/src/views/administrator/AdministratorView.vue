<script setup lang="ts">
import { ref, onMounted } from 'vue';
import AdministratorArea from './components/AdministratorArea.vue';
import type { Navigation } from '@/types/navigation';

// Service API
import { get_main_data } from '@/service/administrator';

const navigation = ref<Navigation>([]);

async function fetchData() {
  const response = await get_main_data();
  navigation.value = response.data;
}

onMounted(async () => {
  await fetchData();
});
</script>

<template>
  <AdministratorArea :navigation="navigation" />
</template>
