<script setup lang="ts">
import { useRoute } from 'vue-router';
import { ref, onMounted } from 'vue';

const dynamicComponent = ref();

const route = useRoute();

async function loadComponent(uuid: string) {
  try {
    const module = await import(`@/themes/${uuid}/LoginAbsensi.vue`);
    dynamicComponent.value = module.default;
  } catch {
    const module = await import(`@/themes/default/LoginAbsensi.vue`);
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
</template>
