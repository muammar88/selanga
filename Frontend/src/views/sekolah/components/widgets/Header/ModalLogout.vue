<script setup lang="ts">
import { useRouter } from 'vue-router';
import BaseFormModal from '@/components/Modal/Form.vue';

import { IconLogout } from '@tabler/icons-vue';
import { useTabStore } from '@/stores/useTabStore';
import { useAuthStore } from '@/stores/authStore';
import { useSekolahStore } from '@/stores/sekolahStore';
import type { StyleValue } from 'vue';

defineProps<{
  isOpen: boolean;
  themeStyle?: StyleValue;
}>();
const emit = defineEmits(['close']);
const router = useRouter();
const tabStore = useTabStore();
const authStore = useAuthStore();
const sekolahStore = useSekolahStore();

import api from '@/service/api_sekolah';

const handleLogout = async () => {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    tabStore.clearTab();
    authStore.clearUser();
    sekolahStore.clearPageMeta();
    localStorage.removeItem('uuid');
    localStorage.removeItem('user-role');
    router.push('/login');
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
    :theme-style="themeStyle"
    @submit="handleLogout"
  >
    <template #submit-icon>
      <IconLogout size="16" />
    </template>

    <div class="text-center py-4">
      <!-- Icon Holder -->
      <div
        class="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center text-red-500 mx-auto mb-6 shadow-lg shadow-red-100/50 dark:shadow-none"
      >
        <IconLogout size="40" stroke-width="2.5" />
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
