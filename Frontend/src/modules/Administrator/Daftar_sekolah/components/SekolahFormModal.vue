<script setup lang="ts">
import InputFile from '@/components/Form/InputFile.vue';
import InputPassword from '@/components/Form/InputPassword.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import { sekolahService } from '@/service/administrator/sekolah';
import { ref, watch } from 'vue';

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: any | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit', data: FormData): void;
}>();

const form = ref({
  name: '',
  username: '',
  alamat: '',
  password: '',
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

const handleSubmit = () => {
  const formData = new FormData();
  formData.append('name', form.value.name);
  formData.append('username', form.value.username);
  if (form.value.alamat) formData.append('alamat', form.value.alamat);

  // Mode add wajib password. Mode edit optional
  if (props.mode === 'add' || (props.mode === 'edit' && form.value.password)) {
    formData.append('password', form.value.password);
  }

  // Tambahkan file kalau ada
  if (fileInputRef.value) {
    const file = fileInputRef.value.getFile();
    if (file) {
      formData.append('logo', file);
    }
  }

  emit('submit', formData);
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Sekolah Baru' : 'Edit Data Sekolah'"
    :loading="loading || isLoadingData"
    submit-label="Simpan Data"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.name"
          id="name"
          label="Nama Sekolah"
          placeholder="Masukkan nama sekolah"
          required
        />

        <InputText
          v-model="form.username"
          id="username"
          label="Username"
          placeholder="Masukkan username login"
          required
        />
      </div>

      <InputPassword
        v-model="form.password"
        id="password"
        :label="mode === 'add' ? 'Password' : 'Password Baru (Opsional)'"
        :placeholder="mode === 'add' ? 'Masukkan password' : 'Kosongkan jika tidak ingin diubah'"
        :required="mode === 'add'"
        :note="
          mode === 'add' ? 'Minimal 6 karakter' : 'Isi hanya jika ingin mengganti password lama'
        "
      />

      <TextArea
        v-model="form.alamat"
        id="alamat"
        label="Alamat Sekolah"
        placeholder="Masukkan alamat lengkap sekolah"
        :rows="3"
      />

      <div class="bg-gray-50 p-4 rounded-lg border border-gray-100">
        <InputFile
          ref="fileInputRef"
          id="logo"
          label="Logo Sekolah (Opsional)"
          buttonText="Pilih Gambar Logo"
          accept=".jpg,.jpeg,.png,.webp"
          :maxSize="2048"
          :initialFileName="initialFileName"
          :initialPreview="initialPreviewUrl"
          :showPreview="true"
        />
      </div>
    </div>
  </BaseFormModal>
</template>
