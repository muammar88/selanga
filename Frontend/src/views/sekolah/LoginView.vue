<script setup lang="ts">
import { useRoute } from 'vue-router';
import { ref, onMounted } from 'vue';

const dynamicComponent = ref();

const route = useRoute();

async function loadComponent(uuid: string) {
  try {
    console.log('1');
    const module = await import(`@/themes/${uuid}/LoginSekolah.vue`);
    dynamicComponent.value = module.default;
  } catch {
    console.log('2');
    const module = await import(`@/themes/default/LoginSekolah.vue`);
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
