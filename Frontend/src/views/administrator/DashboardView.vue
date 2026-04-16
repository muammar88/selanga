<script setup lang="ts">
import { useAuthStore } from '@/stores/authStore';
import type { Navigation } from '@/types/navigation';
import { onMounted, ref } from 'vue';
import { useHead } from '@vueuse/head';
import AdministratorArea from './components/AdministratorArea.vue';

// Service API
import { get_main_data } from '@/service/administrator';

const navigation = ref<Navigation>([]);
const authStore = useAuthStore();

useHead({
  meta: {
    title: 'Dashboard',
    requiresAuth: true,
    authType: 'dashboard',
  },
});

async function fetchData() {
  try {
    const response = await get_main_data();
    navigation.value = response.data;
  } catch (error) {
    console.log('xxxx');
    console.log(error);
    console.log('xxxx');
    // localStorage.removeItem('token-administrator');
    // localStorage.removeItem('token-administrator-refresh');
    // window.location.href = '/login';
  }
}

onMounted(async () => {
  await fetchData();
  await authStore.fetchUser(true);
});
</script>

<template>
  <AdministratorArea :navigation="navigation" />
</template>
