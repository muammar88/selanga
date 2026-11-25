<script setup lang="ts">
import AccountDropdown from '@/components/AccountDropdown.vue';
const emit = defineEmits<{
  (event: 'openProfile'): void;
  (event: 'logout'): void;
}>();
</script>

<template>
  <AccountDropdown school @open-profile="emit('openProfile')" @logout="emit('logout')" />
</template>
