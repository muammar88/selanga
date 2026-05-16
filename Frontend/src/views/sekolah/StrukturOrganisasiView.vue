<script setup lang="ts">
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useHead } from '@vueuse/head';
import axios from 'axios';
import { onMounted, ref, watch } from 'vue';
import type { Component } from 'vue';

const sekolahStore = useSekolahStore();

const dynamicComponent = ref<Component | null>(null);
const isLoading = ref(true);

async function loadComponent(uuid: string) {
  try {
    isLoading.value = true;

    const realURL = `${API_URL}/sekolah/${uuid}/uuid_check`;
    const res = await axios.get(realURL);
    const data = res.data?.data;

    // 🔥 set meta ke store
    sekolahStore.setPageMeta({
      theme: data?.theme_path || 'default',
      title: data?.title,
      description: data?.description || 'Description',
      icon: data?.icon,
      loginLink: `/login`,
      logo: data?.logo,
      meta: data?.meta,
    });

    // 🔥 set head (SEO)
    useHead({
      title: `Struktur Organisasi | ${sekolahStore.pageMeta.title || 'Sekolah'}`,
      meta: [
        {
          name: 'description',
          content: `Struktur Organisasi ${sekolahStore.pageMeta.title}`,
        },
      ],
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          href: `${API_URL}/public/sekolah/icon/${sekolahStore.pageMeta.icon}`,
        },
      ],
    });

    // 🔥 load theme dynamic
    const module = await import(`@/themes/${sekolahStore.pageMeta.theme}/StrukturOrganisasi.vue`);
    dynamicComponent.value = module.default;
  } catch (error: any) {
    const status = error?.response?.status;
    if (status !== 200) {
      const module = await import('@/views/errors/NotFoundView.vue');
      dynamicComponent.value = module.default;
    } else {
      const module = await import('@/themes/default/StrukturOrganisasi.vue');
      dynamicComponent.value = module.default;
    }
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  if (!sekolahStore.uuid) {
    import('@/views/errors/NotFoundView.vue').then((module) => {
      dynamicComponent.value = module.default;
    });
    return;
  }
  loadComponent(sekolahStore.uuid);
});

watch(
  () => sekolahStore.uuid,
  (newUuid) => {
    if (newUuid) {
      loadComponent(newUuid);
    }
  },
);
</script>

<template>
  <component :is="dynamicComponent" />
</template>
