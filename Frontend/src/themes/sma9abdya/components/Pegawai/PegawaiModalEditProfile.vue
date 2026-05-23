<script setup lang="ts">
import InputPassword from '@/components/Form/InputPassword.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import api from '@/service/api_pegawai';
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
const jabatanOptions = ref<{ id: number; name: string }[]>([]);

const form = ref({
  name: '',
  nip: '',
  jabatan_id: null as number | null,
  username: '',
  password: '',
  confirmPassword: '',
});

const loadInitialData = async () => {
  try {
    isLoading.value = true;
    
    // Fetch profile
    const resp = await api.get('/pegawai/profil');
    const respData = resp.data?.data || {};
    
    form.value.username = respData.username || '';
    form.value.name = respData.name || '';
    form.value.nip = respData.nip || '';
    form.value.jabatan_id = respData.jabatan_id || null;

    // Fetch jabatan options
    const jabatanResp = await api.get('/jabatan/options');
    jabatanOptions.value = jabatanResp.data?.data || [];
  } catch (error) {
    console.error('Gagal memuat data profil:', error);
  } finally {
    isLoading.value = false;
  }
};

const validateForm = () => {
  errors.value = {};
  let isValid = true;

  if (!form.value.name) {
    errors.value.name = 'Nama tidak boleh kosong';
    isValid = false;
  }
  if (!form.value.jabatan_id) {
    errors.value.jabatan_id = 'Jabatan harus dipilih';
    isValid = false;
  }
  if (!form.value.username) {
    errors.value.username = 'Username tidak boleh kosong';
    isValid = false;
  }

  if (form.value.password || form.value.confirmPassword) {
    if (form.value.password.length < 6) {
      errors.value.password = 'Kata sandi minimal 6 karakter';
      isValid = false;
    }

    if (form.value.password !== form.value.confirmPassword) {
      errors.value.confirmPassword = 'Kata sandi dan konfirmasi tidak cocok';
      isValid = false;
    }
  }

  return isValid;
};

const handleSave = async () => {
  if (!validateForm()) return;

  const payload: any = {
    username: form.value.username,
    name: form.value.name,
    nip: form.value.nip,
    jabatan_id: Number(form.value.jabatan_id),
  };

  if (form.value.password) {
    payload.password = form.value.password;
    payload.confirmPassword = form.value.confirmPassword;
  }

  try {
    isLoading.value = true;
    await api.put('/update-profile/pegawai', payload);

    displayNotification('Profil berhasil diperbarui', 'success');
    
    // Update local storage so that Pegawai.vue has the fresh name
    const stored = localStorage.getItem('pegawai_data');
    if (stored) {
        const pd = JSON.parse(stored);
        pd.name = form.value.name;
        pd.username = form.value.username;
        pd.nip = form.value.nip;
        pd.jabatan_id = form.value.jabatan_id;
        localStorage.setItem('pegawai_data', JSON.stringify(pd));
    }

    setTimeout(() => {
      emit('close');
      form.value.password = '';
      form.value.confirmPassword = '';
      window.location.reload(); // Reload immediately to apply new data globally
    }, 1500);
  } catch (error: any) {
    console.error('Update gagal:', error);
    const msg = error?.response?.data?.message ?? 'Gagal memperbarui profil. Silakan coba lagi.';
    displayNotification(typeof msg === 'string' ? msg : msg[0] || 'Error', 'error');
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
    title="Edit Profil & Kata Sandi"
    :loading="isLoading"
    submit-label="Simpan Perubahan"
    submit-variant="pegawai"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSave"
  >
    <div class="space-y-6">
      <div class="mb-2">
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-[0.2em]">
          Pengaturan Akun Pegawai
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.name"
          id="pegawai-name"
          label="Nama Lengkap"
          placeholder="Masukkan nama lengkap"
          required
          :error="errors.name"
        />
        <InputText
          v-model="form.nip"
          id="pegawai-nip"
          label="NIP / NUPTK"
          placeholder="Masukkan NIP (opsional)"
          :error="errors.nip"
        />
      </div>
      <div>
        <SelectField
          v-model="form.jabatan_id"
          label="Jabatan"
          :options="jabatanOptions"
          placeholder="Pilih Jabatan"
          required
          :error="errors.jabatan_id"
        />
      </div>

      <div class="grid grid-cols-1 gap-5">
        <InputText
          v-model="form.username"
          id="pegawai-username"
          label="Username Login"
          placeholder="Masukkan username"
          required
          :error="errors.username"
        />
      </div>

      <!-- Divider -->
      <div class="flex items-center gap-3 py-1">
        <div class="flex-1 h-px bg-gray-100 dark:bg-gray-700"></div>
        <span class="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">
          Ganti Kata Sandi
        </span>
        <div class="flex-1 h-px bg-gray-100 dark:bg-gray-700"></div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputPassword
          v-model="form.password"
          id="pegawai-password"
          label="Kata Sandi Baru"
          placeholder="Kosongkan jika tidak ingin ganti"
          :note="'Minimal 6 karakter'"
          :error="errors.password"
        />

        <InputPassword
          v-model="form.confirmPassword"
          id="pegawai-confirmPassword"
          label="Konfirmasi Kata Sandi"
          placeholder="Ulangi kata sandi baru"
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
