<script setup lang="ts">
import { get_main_data } from '@/service/sekolah';
import { useAuthStore } from '@/stores/authStore';
import { useSekolahStore } from '@/stores/sekolahStore';
import type { Navigation } from '@/types/navigation';
import type { Sekolah } from '@/types/sekolah';
import { useHead } from '@vueuse/head';
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import DasboardArea from './components/DashboardArea.vue';

const route = useRoute();
const navigation = ref<Navigation>([]);
const sekolah = ref<Sekolah>();
const authStore = useAuthStore();
const sekolahStore = useSekolahStore();

// Jangan tampilkan identitas dari dashboard sebelumnya selama profil sesi ini dimuat.
authStore.clearUser();

async function fetchData() {
  try {
    const response = await get_main_data();
    navigation.value = response.data.menus;
    sekolah.value = response.data.sekolah;
    sekolahStore.setThemeColors(
      response.data.sekolah.primary_color,
      response.data.sekolah.secondary_color,
      response.data.sekolah.meta?.colors,
    );

    sekolahStore.setPageMeta({
      theme: response.data?.sekolah.theme_path || 'default',
      title: response.data?.sekolah.title || 'Selanga',
      description: response.data?.sekolah.description || 'Description',
      icon: response.data?.sekolah.icon || 'favicon.ico',
      loginLink: `${route.params.uuid}/login`,
      logo: response.data?.sekolah.logo,
      meta: response.data?.sekolah.meta,
      subscription_end_at: response.data?.sekolah.subscription_end_at,
      subscription_start_at: response.data?.sekolah.subscription_start_at,
    });

    useHead({
      title: 'Dashboard Area || ' + (sekolah.value?.name || 'Dashboard Sekolah'),
      meta: [
        {
          name: 'description',
          content: sekolah.value?.description || 'Dashboard Sekolah',
        },
        {
          property: 'og:title',
          content: sekolah.value?.name || 'Dashboard Sekolah',
        },
        {
          property: 'og:description',
          content: sekolah.value?.description || 'Dashboard Sekolah',
        },
      ],
    });
  } catch (error) {
    window.location.href = `/login`;
  }
}

onMounted(async () => {
  await fetchData();
  await authStore.fetchUser(false);
});
</script>
<template>
  <DasboardArea :navigation="navigation" :sekolah="sekolah" />
</template>
