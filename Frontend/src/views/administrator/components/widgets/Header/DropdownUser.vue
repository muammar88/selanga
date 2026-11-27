<script setup lang="ts">
import AccountDropdown from '@/components/AccountDropdown.vue';
const emit = defineEmits<{
  (event: 'openProfile'): void;
  (event: 'openTwoFactor'): void;
  (event: 'logout'): void;
}>();
</script>

<template>
  <AccountDropdown
    @open-profile="emit('openProfile')"
    @open-two-factor="emit('openTwoFactor')"
    @logout="emit('logout')"
  />
</template>
