<script setup lang="ts">
import BaseFormModal from '@/components/Modal/Form.vue';
import { useTabStore } from '@/stores/useTabStore';

defineProps<{
  isOpen: boolean;
}>();
const emit = defineEmits(['close']);
const tabStore = useTabStore();

import api from '@/service/api_administrator';

const handleLogout = async () => {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    tabStore.clearTab();
    localStorage.removeItem('user-role');
    window.location.href = '/login';
  }
};
</script>

<template>
  <BaseFormModal
    :show="isOpen"
    title="Konfirmasi Logout"
    submit-label="Logout"
    @close="emit('close')"
    @cancel="emit('close')"
    size="max-w-xs"
    @submit="handleLogout"
  >
    <template #submit-icon>
      <font-awesome-icon :icon="['fas', 'right-from-bracket']" />
    </template>

    <div class="text-center py-4">
      <!-- Icon Holder -->
      <div
        class="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center text-red-500 mx-auto mb-6 shadow-lg shadow-red-100/50 dark:shadow-none"
      >
        <font-awesome-icon :icon="['fas', 'right-from-bracket']" class="text-3xl" />
      </div>

      <div class="mb-2">
        <p class="text-[13px] text-gray-400 font-medium leading-relaxed">
          Apakah Anda yakin ingin keluar dari sistem? Sesi Anda akan berakhir.
        </p>
      </div>
    </div>
  </BaseFormModal>
</template>

<style scoped>
/* No extra styles needed as BaseFormModal handles it */
</style>
