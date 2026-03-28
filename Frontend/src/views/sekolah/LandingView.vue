<script setup lang="ts">
import { useRoute } from 'vue-router';
import { ref, onMounted, watch } from 'vue';
import { useHead } from '@vueuse/head';
import axios from 'axios';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

const sekolahStore = useSekolahStore();

// const pageMeta = ref({
//   theme: 'default',
//   title: 'Selanga',
//   description: 'Description',
//   icon: 'favicon.ico',
//   loginLink: '',
//   logo: 'default.webp',
//   alt_logo: '',
// });

const pageMeta = sekolahStore.pageMeta;

const dynamicComponent = ref<any>(null);
const isLoading = ref(true);

const route = useRoute();

async function loadComponent(uuid: string) {
  try {
    isLoading.value = true;
    const realURL = `${API_URL}/sekolah/${uuid}/uuid_check`;
    const res = await axios.get(realURL);

    sekolahStore.setPageMeta({
      theme: res.data?.data?.theme_path || 'default',
      title: res.data?.data?.title || 'Selanga',
      description: res.data?.data?.description || 'Description',
      icon: res.data?.data?.icon || 'favicon.ico',
      loginLink: `${route.params.uuid}/login`,
      logo: res.data?.data?.logo,
    });

    useHead({
      title: sekolahStore.pageMeta.title,
      meta: [
        {
          name: 'description',
          content: sekolahStore.pageMeta.description,
        },
        {
          property: 'og:title',
          content: sekolahStore.pageMeta.title,
        },
        {
          property: 'og:description',
          content: sekolahStore.pageMeta.description,
        },
      ],
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          href: API_URL + `/public/sekolah/icon/${sekolahStore.pageMeta.icon}`,
        },
      ],
    });

    const module = await import(`@/themes/${sekolahStore.pageMeta.theme}/Landing.vue`);
    dynamicComponent.value = module.default;
  } catch (error: any) {
    const status = error.response?.status;

    if (status != 200) {
      const module = await import(`@/views/errors/NotFoundView.vue`);
      dynamicComponent.value = module.default;
    } else {
      const module = await import(`@/themes/default/Landing.vue`);
      dynamicComponent.value = module.default;
    }
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  const uuid = route.params.uuid as string;
  loadComponent(uuid);
});

watch(
  () => route.params.uuid,
  (newUuid) => {
    if (newUuid) {
      loadComponent(newUuid as string);
    }
  },
);
</script>

<template>
  <component :is="dynamicComponent" v-if="dynamicComponent" />
</template>
