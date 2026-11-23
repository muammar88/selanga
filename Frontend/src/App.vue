<script setup lang="ts">
import { RouterView } from 'vue-router';
import { useSchoolFavicon } from '@/composables/useSchoolFavicon';

useSchoolFavicon();
</script>
<template>
  <RouterView />
</template>
