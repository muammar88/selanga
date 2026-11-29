<script setup lang="ts">
import InputFile from '@/components/Form/InputFile.vue';
import InputPassword from '@/components/Form/InputPassword.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { sekolahService } from '@/service/administrator/sekolah';
import { brokersService } from '@/service/administrator/brokers';
import { getSchoolLogoUrl } from '@/utils/schoolBranding';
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
}>();

const errors = ref<Record<string, string>>();

const defaultForm = () => ({
  name: '',
  username: '',
  alamat: '',
  password: '',
  konf_password: '',
  waktu_berlangganan: 0,
  theme_path: '',
  brokers: [] as Array<{ brokerId: number; feeAmount: string }>,
});

const form = ref(defaultForm());

const fileInputRef = ref<InstanceType<typeof InputFile> | null>(null);
const initialPreviewUrl = ref('');
const initialFileName = ref('');
const isLoading = ref(false);
const brokerOptions = ref<Array<{ id: number; name: string }>>([]);
const brokerError = ref('');

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
  initialFileName.value = '';
  initialPreviewUrl.value = '';
  brokerError.value = '';
  fileInputRef.value?.clearFile();
};

// Fungsi khusus untuk me-load data sekolah saat mode Edit
const loadFormData = async () => {
  try {
    brokerOptions.value = await brokersService.options();
  } catch {
    brokerError.value = 'Daftar broker gagal dimuat.';
  }
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await sekolahService.getById(props.initialData.id.toString());
      const data = response.data;

      form.value = {
        name: data.name ?? '',
        username: data.username ?? '',
        alamat: data.alamat ?? '',
        password: '',
        konf_password: '',
        waktu_berlangganan: 0,
        theme_path: data.theme_path ?? '',
        brokers: (data.brokerAssignments ?? [])
          .filter((assignment: any) => assignment.isActive)
          .map((assignment: any) => ({
            brokerId: assignment.brokerId,
            feeAmount: assignment.feeAmount,
          })),
      };

      // Setup initial preview for logo
      if (data.logo && data.logo != 'default.webp') {
        initialFileName.value = data.logo;
        initialPreviewUrl.value = getSchoolLogoUrl(data.logo);
      } else {
        initialFileName.value = '';
        initialPreviewUrl.value = '';
      }
    } catch (error) {
      // Fallback ke initialData
      form.value = {
        name: props.initialData.name || '',
        username: props.initialData.username || '',
        alamat: props.initialData.alamat || '',
        password: '',
        konf_password: '',
        waktu_berlangganan: 0,
        theme_path: '',
        brokers: [],
      };

      if (props.initialData.logo) {
        initialFileName.value = props.initialData.logo;
        initialPreviewUrl.value = getSchoolLogoUrl(props.initialData.logo);
      } else {
        initialFileName.value = '';
        initialPreviewUrl.value = '';
      }
    } finally {
      isLoading.value = false;
    }
  } else {
    resetForm();
  }
};

// Pengawas untuk trigger pengambilan data saat modal terbuka
watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await loadFormData();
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
    errors.value.waktu_berlangganan = 'Waktu berlangganan harus lebih besar dari 0';
    isValid = false;
  }

  if (form.value.password != form.value.konf_password) {
    errors.value.konf_password = 'Konfirmasi password tidak sama dengan password.';
    isValid = false;
  }
  const brokerIds = form.value.brokers.map((assignment) => assignment.brokerId);
  if (new Set(brokerIds).size !== brokerIds.length) {
    brokerError.value = 'Broker yang sama tidak boleh dipilih dua kali.';
    isValid = false;
  }
  if (
    form.value.brokers.some(
      (assignment) =>
        !Number.isSafeInteger(assignment.brokerId) ||
        !/^(?!0+$)\d{1,18}$/.test(String(assignment.feeAmount)),
    )
  ) {
    brokerError.value = 'Pilih broker dan isi fee rupiah yang valid.';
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
  formData.append('waktu_berlangganan', String(form.value.waktu_berlangganan));
  formData.append('brokers', JSON.stringify(form.value.brokers));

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

    emit('close');
    resetForm();
  } catch (error: any) {
    console.error('Submit error:', error);

    const errMessage = error.response?.data?.message || 'Gagal menyimpan data sekolah';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Sekolah Baru' : 'Edit Data Sekolah'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambah Sekolah Baru' : 'Perbaharui Data Sekolah'"
    @close="
      emit('close');
      resetForm();
    "
    @cancel="
      emit('close');
      resetForm();
    "
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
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
      <section class="rounded-xl border border-gray-200 p-4">
        <div class="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 class="font-bold text-gray-800">Broker dan Fee Perpanjangan</h3>
            <p class="text-xs text-gray-500">Fee tetap per sekolah–broker dan hanya tercatat saat renewal tahunan berhasil.</p>
          </div>
          <button
            type="button"
            class="rounded-lg border border-gray-300 px-3 py-2 text-sm font-bold"
            @click="form.brokers.push({ brokerId: brokerOptions[0]?.id ?? 0, feeAmount: '' })"
          >
            Tambah Broker
          </button>
        </div>
        <p v-if="brokerError" role="alert" class="mb-2 text-sm text-rose-700">{{ brokerError }}</p>
        <div class="space-y-2">
          <div v-for="(assignment, index) in form.brokers" :key="index" class="grid gap-2 sm:grid-cols-[1fr_180px_auto]">
            <select v-model.number="assignment.brokerId" class="min-h-10 rounded-lg border border-gray-300 px-2">
              <option v-for="broker in brokerOptions" :key="broker.id" :value="broker.id">{{ broker.name }}</option>
            </select>
            <input v-model="assignment.feeAmount" inputmode="numeric" placeholder="Fee dalam rupiah" class="min-h-10 rounded-lg border border-gray-300 px-2" />
            <button type="button" class="rounded-lg px-3 text-sm font-bold text-rose-700" @click="form.brokers.splice(index, 1)">Hapus</button>
          </div>
          <p v-if="form.brokers.length === 0" class="text-sm text-gray-500">Tidak ada broker. Sekolah tetap dapat melakukan renewal tanpa fee.</p>
        </div>
      </section>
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
