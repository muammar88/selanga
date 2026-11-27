<script setup lang="ts">
import InputPassword from '@/components/Form/InputPassword.vue';
import InputText from '@/components/Form/InputText.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { getMe, update } from '@/service/update_profile_admin';
import { onMounted, ref, watch } from 'vue';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits(['close']);

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const isLoading = ref(false);
const errors = ref<Record<string, string>>({});

const form = ref({
  fullname: '',
  username: '',
  currentPassword: '',
  password: '',
  confirmPassword: '',
});

const loadInitialData = async () => {
  try {
    isLoading.value = true;
    const res = await getMe();
    const profile = res.data;
    form.value.fullname = profile.fullname;
    form.value.username = profile.username;
  } catch (error) {
    console.error('Gagal memuat data profil admin:', error);
  } finally {
    isLoading.value = false;
  }
};

const validateForm = () => {
  errors.value = {};
  let isValid = true;

  if (!form.value.fullname) {
    errors.value.fullname = 'Nama tidak boleh kosong';
    isValid = false;
  }

  if (!form.value.username) {
    errors.value.username = 'Username tidak boleh kosong';
    isValid = false;
  }

  if (form.value.password || form.value.confirmPassword) {
    if (!form.value.currentPassword) {
      errors.value.currentPassword = 'Password saat ini wajib diisi';
      isValid = false;
    }
    if (form.value.password.length < 6) {
      errors.value.password = 'Password minimal 6 karakter';
      isValid = false;
    }

    if (form.value.password !== form.value.confirmPassword) {
      errors.value.confirmPassword = 'Password dan konfirmasi tidak cocok';
      isValid = false;
    }
  }

  return isValid;
};

const handleSave = async () => {
  if (!validateForm()) return;

  const payload: Record<string, string> = {
    fullname: form.value.fullname,
    username: form.value.username,
  };

  if (form.value.password) {
    payload.password = form.value.password;
    payload.confirmPassword = form.value.confirmPassword;
    payload.currentPassword = form.value.currentPassword;
  }

  try {
    isLoading.value = true;
    const res = await update(payload);

    // Token baru kini dikelola via cookie oleh backend


    displayNotification('Profil berhasil diperbarui', 'success');

    setTimeout(() => {
      emit('close');
      form.value.password = '';
      form.value.confirmPassword = '';
      form.value.currentPassword = '';
    }, 1500);
  } catch (error: any) {
    console.error('Update gagal:', error);
    const msg = error?.response?.data?.message ?? 'Gagal memperbarui profil. Silakan coba lagi.';
    displayNotification(msg, 'error');
  } finally {
    isLoading.value = false;
  }
};

watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      loadInitialData();
      errors.value = {};
      form.value.password = '';
      form.value.confirmPassword = '';
      form.value.currentPassword = '';
    }
  },
);

onMounted(() => {
  if (props.isOpen) loadInitialData();
});
</script>

<template>
  <BaseFormModal
    :show="isOpen"
    title="Edit Profil"
    :loading="isLoading"
    submit-label="Simpan Perubahan"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSave"
  >
    <div class="space-y-6">
      <div class="mb-2">
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-[0.2em]">
          Profile Information
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.fullname"
          id="admin-fullname"
          label="Nama Lengkap"
          placeholder="Masukkan nama lengkap"
          required
          :error="errors.fullname"
        />

        <InputText
          v-model="form.username"
          id="admin-username"
          label="Username"
          placeholder="Masukkan username"
          required
          :error="errors.username"
        />
      </div>

      <!-- Divider -->
      <div class="flex items-center gap-3 py-1">
        <div class="flex-1 h-px bg-gray-100 dark:bg-gray-700"></div>
        <span
          class="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest"
        >
          Ganti Password
        </span>
        <div class="flex-1 h-px bg-gray-100 dark:bg-gray-700"></div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputPassword
          v-model="form.currentPassword"
          id="admin-currentPassword"
          label="Password Saat Ini"
          placeholder="Diperlukan untuk mengganti password"
          :error="errors.currentPassword"
        />
        <InputPassword
          v-model="form.password"
          id="admin-password"
          label="Password Baru"
          placeholder="Kosongkan jika tidak ingin ganti"
          :note="'Minimal 6 karakter'"
          :error="errors.password"
        />

        <InputPassword
          v-model="form.confirmPassword"
          id="admin-confirmPassword"
          label="Konfirmasi Password"
          placeholder="Ulangi password baru"
          :error="errors.confirmPassword"
        />
      </div>
    </div>
  </BaseFormModal>

  <!-- Notification Modal -->
  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>

<style scoped>
/* Custom styling if needed */
</style>
