<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { settingTelegramService } from '@/service/sekolah/setting_telegram';
import { useNotification } from '@/composables/useNotification';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import Notification from '@/components/Modal/Notification.vue';

const { showNotification, notificationType, notificationMessage, displayNotification } =
  useNotification();

const form = ref({
  telegram_bot_token: '',
  telegram_chat_id: '',
});

const isLoading = ref(false);
const isSubmitting = ref(false);

const fetchData = async () => {
  isLoading.value = true;
  try {
    const response = await settingTelegramService.get();
    if (response.data) {
      form.value.telegram_bot_token = response.data.telegram_bot_token || '';
      form.value.telegram_chat_id = response.data.telegram_chat_id || '';
    }
  } catch (error) {
    console.error('Gagal memuat data pengaturan telegram:', error);
    displayNotification('Gagal memuat data pengaturan telegram', 'error');
  } finally {
    isLoading.value = false;
  }
};

const handleSubmit = async () => {
  isSubmitting.value = true;
  try {
    await settingTelegramService.update(form.value);
    displayNotification('Pengaturan telegram berhasil diperbarui', 'success');
  } catch (error: any) {
    console.error('Gagal memperbarui pengaturan telegram:', error);
    const errMessage =
      error.response?.data?.message || 'Gagal memperbarui data pengaturan telegram';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(async () => {
  await fetchData();
});
</script>

<template>
  <div class="px-8 py-6">
    <!-- Header -->
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1
          class="text-3xl font-black school-theme-accent dark:text-white mb-2 uppercase tracking-tight font-semibold"
        >
          Pengaturan Telegram
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Konfigurasi API Telegram untuk Notifikasi Sekolah
        </p>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex justify-center items-center py-24">
      <LoadingSpinner />
    </div>

    <!-- Form Section -->
    <div v-else class="max-w-3xl space-y-6">
      <div
        class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md"
      >
        <div class="flex items-center gap-3 mb-5">
          <div
            class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold"
          >
            !
          </div>
          <h2 class="text-lg font-bold text-gray-800">API Credentials</h2>
        </div>

        <div class="space-y-4">
          <div class="space-y-1">
            <label class="block text-sm font-bold text-gray-700">Telegram Bot Token</label>
            <input
              v-model="form.telegram_bot_token"
              type="text"
              placeholder="Masukkan Bot Token dari BotFather..."
              class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none font-mono"
            />
            <p class="text-[10px] text-gray-400 mt-1 italic">
              Dapatkan token ini dengan membuat bot melalui @BotFather di Telegram.
            </p>
          </div>

          <div class="space-y-1">
            <label class="block text-sm font-bold text-gray-700">Telegram Chat ID</label>
            <input
              v-model="form.telegram_chat_id"
              type="text"
              placeholder="Masukkan Chat ID tujuan..."
              class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none font-mono"
            />
            <p class="text-[10px] text-gray-400 mt-1 italic">
              ID grup atau channel tujuan pengiriman pesan.
            </p>
          </div>
        </div>
      </div>

      <!-- Action Button -->
      <div class="flex justify-end pt-4">
        <button
          @click="handleSubmit"
          :disabled="isSubmitting"
          class="school-theme-primary-action px-8 py-3.5 text-sm font-bold rounded-xl shadow-lg transition flex items-center gap-2"
        >
          <svg
            v-if="isSubmitting"
            class="animate-spin h-5 w-5 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            ></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </div>
    </div>

    <!-- Notification -->
    <Notification
      :showNotification="showNotification"
      :notificationType="notificationType"
      :notificationMessage="notificationMessage"
      @close="showNotification = false"
    />
  </div>
</template>
