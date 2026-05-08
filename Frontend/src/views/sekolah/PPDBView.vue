<!-- <script setup lang="ts">
import { useRoute } from 'vue-router';
import { ref, onMounted } from 'vue';

const dynamicComponent = ref();

const route = useRoute();

async function loadComponent(uuid: string) {
  try {
    const module = await import(`@/themes/${uuid}/PPDB.vue`);
    dynamicComponent.value = module.default;
  } catch {
    const module = await import(`@/themes/default/PPDB.vue`);
    dynamicComponent.value = module.default;
  }
}

onMounted(() => {
  const uuid = route.params.uuid as string;
  loadComponent(uuid);
});
</script>

<template>
  <component :is="dynamicComponent" v-if="dynamicComponent" />
</template> -->


<script setup lang="ts">
import { useRoute } from 'vue-router';
import axios from 'axios';
import { useHead } from '@vueuse/head';
import { ref, onMounted } from 'vue';
// import { useSekolahStore } from '@/stores/sekolahStore';
import { useSekolahStore } from '@/stores/sekolahStore';
import { API_URL } from '@/config/config';

const sekolahStore = useSekolahStore();

const dynamicComponent = ref();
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
      subscription_end_at: res.data?.data?.subscription_end_at,
      subscription_start_at: res.data?.data?.subscription_start_at,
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

    const module = await import(`@/themes/${sekolahStore.pageMeta.theme}/PPDB.vue`);
    dynamicComponent.value = module.default;
  } catch (error: any) {
    const status = error.response?.status;

    if (status != 200) {
      const module = await import(`@/views/errors/NotFoundView.vue`);
      dynamicComponent.value = module.default;
    } else {
      const module = await import(`@/themes/default/PPDB.vue`);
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
</script>

<template>
  <component :is="dynamicComponent" v-if="dynamicComponent" />
</template>
