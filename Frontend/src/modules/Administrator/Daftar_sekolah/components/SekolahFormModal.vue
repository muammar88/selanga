<script setup lang="ts">
import InputFile from '@/components/Form/InputFile.vue';
import InputPassword from '@/components/Form/InputPassword.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import { sekolahService } from '@/service/administrator/sekolah';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
// import { sekolahService } from '@/service/administrator/sekolah';

import { ref, watch } from 'vue';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: any | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  // (e: 'submit', data: FormData): void;
}>();

const errors = ref<Record<string, string>>();

const form = ref({
  name: '',
  username: '',
  alamat: '',
  password: '',
  konf_password: '',
  waktu_berlangganan: 0,
  theme_path: '',
});

const fileInputRef = ref<InstanceType<typeof InputFile> | null>(null);
const initialPreviewUrl = ref('');
const initialFileName = ref('');

const isLoadingData = ref(false);

// Watch untuk mereset form setiap kali modal dibuka / initialData berubah
watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      if (props.mode === 'edit' && props.initialData) {
        isLoadingData.value = true;
        try {
          const response = await sekolahService.getById(props.initialData.id.toString());
          const data = response.data || response;

          form.value = {
            name: data.name || '',
            username: data.username || '',
            alamat: data.alamat || '',
            password: '', // Kosongkan password saat edit
            konf_password: '',
            waktu_berlangganan: 0,
            theme_path: data.theme_path || '',
          };

          // Setup initial preview for logo
          if (data.logo) {
            initialFileName.value = data.logo;
            initialPreviewUrl.value = `${import.meta.env.VITE_API_URL}/public/sekolah/${data.logo}`;
          } else {
            initialFileName.value = '';
            initialPreviewUrl.value = '';
          }
        } catch (error) {
          console.error('Gagal fetch data sekolah:', error);
          // Fallback ke initialData
          form.value = {
            name: props.initialData.name || '',
            username: props.initialData.username || '',
            alamat: props.initialData.alamat || '',
            password: '', // Kosongkan password saat edit
            konf_password: '',
            waktu_berlangganan: 0,
            theme_path: '',
          };

          if (props.initialData.logo) {
            initialFileName.value = props.initialData.logo;
            initialPreviewUrl.value = `${import.meta.env.VITE_API_URL}/public/sekolah/${props.initialData.logo}`;
          } else {
            initialFileName.value = '';
            initialPreviewUrl.value = '';
          }
        } finally {
          isLoadingData.value = false;
        }
      } else {
        // Mode Add
        form.value = {
          name: '',
          username: '',
          alamat: '',
          password: '',
          konf_password: '',
          waktu_berlangganan: 0,
          theme_path: '',
        };
        initialFileName.value = '';
        initialPreviewUrl.value = '';

        if (fileInputRef.value) {
          fileInputRef.value.clearFile();
        }
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;

  // Reset errors
  errors.value = {};

  if (form.value.name === '') {
    errors.value.name = 'Nama bank tidak boleh kosong.';
    isValid = false;
  }

  if (form.value.password !== '' && form.value.password.length < 6) {
    errors.value.password =
      'Jumlah karakter pada paassword tidak boleh lebih kecil dari 6 karakter.';
    isValid = false;
  }

  if (props.mode == 'add' && form.value.waktu_berlangganan == 0) {
    console.log('props.mode');
    console.log(props.mode);
    console.log('props.mode');
    errors.value.waktu_berlangganan = 'Waktu berlangganan harus lebih besar dari 0';
    isValid = false;
  }

  if (form.value.password != form.value.konf_password) {
    errors.value.konf_password = 'Konfirmasi password tidak sama dengan password.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const formData = new FormData();
  formData.append('name', form.value.name);
  formData.append('username', form.value.username);
  if (form.value.alamat) formData.append('alamat', form.value.alamat);

  // Mode add wajib password. Mode edit optional
  if (props.mode === 'add' || (props.mode === 'edit' && form.value.password)) {
    formData.append('password', form.value.password);
    formData.append('konf_password', form.value.konf_password);
  }
  formData.append('theme_path', form.value.theme_path);
  formData.append('waktu_berlangganan', form.value.waktu_berlangganan);

  // Tambahkan file kalau ada
  if (fileInputRef.value) {
    const file = fileInputRef.value.getFile();
    if (file) {
      formData.append('logo', file);
    }
  }

  try {
    if (props.mode === 'add') {
      await sekolahService.create(formData);
      displayNotification('Sekolah baru berhasil ditambahkan', 'success');
    } else {
      await sekolahService.update(props.initialData.id.toString(), formData);
      displayNotification('Data sekolah berhasil diperbarui', 'success');
    }
    // showFormModal.value = false;
    // fetchData(); // Reload data
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data sekolah', 'error');
  } finally {
    emit('close');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Sekolah Baru' : 'Edit Data Sekolah'"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah Sekolah Baru' : 'Perbaharui Data Sekolah'"
    @close="
      emit('close');
      errors = {};
      form = {
        name: '',
        username: '',
        alamat: '',
        password: '',
        konf_password: '',
        waktu_berlangganan: 0,
        theme_path: '',
      };
    "
    @cancel="
      emit('close');
      errors = {};
      form = {
        name: '',
        username: '',
        alamat: '',
        password: '',
        konf_password: '',
        waktu_berlangganan: 0,
        theme_path: '',
      };
    "
    @submit="handleSubmit"
  >
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <div class="bg-gray-50 p-4 rounded-lg border border-gray-100">
        <InputFile
          ref="fileInputRef"
          id="logo"
          label="Logo Sekolah"
          buttonText="Pilih Gambar Logo"
          accept=".jpg,.jpeg,.png,.webp"
          :maxSize="2048"
          :initialFileName="initialFileName"
          :initialPreview="initialPreviewUrl"
          :showPreview="true"
          required
        />
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.name"
          id="name"
          label="Nama Sekolah"
          placeholder="Masukkan nama sekolah"
          required
          :errorMessage="errors?.name"
        />

        <InputText
          v-model="form.username"
          id="username"
          label="Username"
          placeholder="Masukkan username login"
          required
          :errorMessage="errors?.username"
        />
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputPassword
          v-model="form.password"
          id="password"
          :label="mode === 'add' ? 'Password' : 'Password Baru (Opsional)'"
          :placeholder="mode === 'add' ? 'Masukkan password' : 'Kosongkan jika tidak ingin diubah'"
          :required="mode === 'add'"
          :note="
            mode === 'add' ? 'Minimal 6 karakter' : 'Isi hanya jika ingin mengganti password lama'
          "
          :error="errors?.password"
        />
        <InputPassword
          v-model="form.konf_password"
          id="konf_password"
          :label="mode === 'add' ? 'Konfirmasi Password' : 'Konfirmasi Password'"
          :placeholder="
            mode === 'add' ? 'Masukkan konfirmasi password' : 'Kosongkan jika tidak ingin diubah'
          "
          :required="mode === 'add'"
          :note="
            mode === 'add' ? 'Minimal 6 karakter' : 'Isi hanya jika ingin mengganti password lama'
          "
          :error="errors?.konf_password"
        />
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div class="md:col-span-1">
          <InputText
            v-model="form.theme_path"
            id="theme_path"
            label="Theme Path"
            placeholder="Masukkan theme path dari sekolah"
            :errorMessage="errors?.theme_path"
            :note="`Masukkan nama path dari theme modifikasi yg dibuat`"
          />
        </div>

        <div class="md:col-span-">
          <InputText
            v-model="form.waktu_berlangganan"
            type="number"
            id="waktu_berlangganan"
            label="Waktu Berlangganan"
            placeholder="Masukkan waktu berlangganan"
            :error="errors?.waktu_berlangganan"
            :note="`Masukkan lama waktu berlangganan dalam bulan`"
          />
        </div>
      </div>

      <TextArea
        v-model="form.alamat"
        id="alamat"
        label="Alamat Sekolah"
        placeholder="Masukkan alamat lengkap sekolah"
        :rows="3"
        :errorMessage="errors?.alamat"
      />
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
