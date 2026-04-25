<script setup lang="ts">
import InputPassword from '@/components/Form/InputPassword.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { pegawaiService } from '@/service/sekolah/pegawai';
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
  nip: '',
  jabatan_id: '',
  gender: '',
  status_pegawai: '',
  status_aktif: '',
  username: '',
  password: '',
  konf_password: '',
});

const form = ref(defaultForm());
const jabatanOptions = ref([]);
const isLoading = ref(false);

// Data Options
const genderOptions = [
  { id: 'laki_laki', name: 'Laki-Laki' },
  { id: 'perempuan', name: 'Perempuan' },
];

const statusPegawaiOptions = [
  { id: 'pns', name: 'PNS' },
  { id: 'pppk', name: 'PPPK' },
  { id: 'honorer', name: 'Honorer' },
  { id: 'kontrak', name: 'Kontrak' },
];

const statusAktifOptions = [
  { id: 'aktif', name: 'Aktif' },
  { id: 'nonaktif', name: 'Nonaktif' },
  { id: 'pensiun', name: 'Pensiun' },
];

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

// Fungsi khusus untuk mengambil data jabatan
const fetchOptionsData = async () => {
  try {
    isLoading.value = true;
    const jabatanSekolahOptionsResponse = await pegawaiService.getJabatanSekolahOptions();
    jabatanOptions.value = jabatanSekolahOptionsResponse.data;
  } catch (error) {
    console.error('Gagal mengambil data jabatan sekolah:', error);
  } finally {
    isLoading.value = false;
  }
};

// Fungsi khusus untuk mengambil detail data pegawai saat mode Edit
const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await pegawaiService.getById(props.initialData.id.toString());
      const data = response.data;

      form.value = {
        name: data.name ?? '',
        nip: data.nip ?? '',
        jabatan_id: data.jabatan_id || 1,
        gender: data.gender ?? '',
        status_pegawai: data.status_pegawai ?? '',
        status_aktif: data.status_aktif ?? '',
        username: data.username ?? '',
        password: '',
        konf_password: '',
      };
    } catch (error) {
      form.value = {
        ...defaultForm(),
        name: props.initialData.name || '',
        nip: props.initialData.nip || '',
        username: props.initialData.username || '',
      };
    } finally {
      isLoading.value = false;
    }
  } else {
    resetForm();
  }
};

// Pengawas untuk trigger urutan pengambilan data saat modal terbuka
watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await fetchOptionsData();
      await loadFormData();
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {}; // Reset errors

  if (form.value.name === '') {
    errors.value.name = 'Nama pegawai tidak boleh kosong.';
    isValid = false;
  }
  if (form.value.username === '') {
    errors.value.username = 'Username tidak boleh kosong.';
    isValid = false;
  }
  if (!form.value.gender) {
    errors.value.gender = 'Pilih jenis kelamin pegawai.';
    isValid = false;
  }
  if (!form.value.status_pegawai) {
    errors.value.status_pegawai = 'Pilih status pegawai.';
    isValid = false;
  }
  if (!form.value.status_aktif) {
    errors.value.status_aktif = 'Pilih status aktif pegawai.';
    isValid = false;
  }

  if (props.mode == 'add' && form.value.password === '') {
    errors.value.password = 'Password tidak boleh kosong pada pegawai baru.';
    isValid = false;
  }
  if (form.value.password !== '' && form.value.password.length < 6) {
    errors.value.password = 'Password tidak boleh lebih kecil dari 6 karakter.';
    isValid = false;
  }
  if (form.value.password !== form.value.konf_password) {
    errors.value.konf_password = 'Konfirmasi password tidak sama dengan password.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload: any = {
    name: form.value.name,
    username: form.value.username,
    nip: form.value.nip || null,
    jabatan_id: Number(form.value.jabatan_id),
    gender: form.value.gender,
    status_pegawai: form.value.status_pegawai,
    status_aktif: form.value.status_aktif,
  };

  if (props.mode === 'add' || (props.mode === 'edit' && form.value.password)) {
    payload.password = form.value.password;
  }

  isLoading.value = true;
  try {
    if (props.mode === 'add') {
      await pegawaiService.create(payload);
      displayNotification('Pegawai baru berhasil ditambahkan', 'success');
    } else {
      await pegawaiService.update(props.initialData.id.toString(), payload);
      displayNotification('Data pegawai berhasil diperbarui', 'success');
    }

    emit('close');
    resetForm();
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data pegawai';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Pegawai Baru' : 'Edit Data Pegawai'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Pegawai' : 'Perbarui Perubahan'"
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
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.name"
          id="name"
          label="Nama Lengkap Pegawai"
          placeholder="Masukkan nama pegawai"
          required
          :errorMessage="errors?.name"
        />

        <InputText
          v-model="form.nip"
          id="nip"
          label="NIP / Identitas (Opsional)"
          placeholder="Ketik jika berstatus PNS/PPPK"
          :errorMessage="errors?.nip"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SelectField
          v-model="form.gender"
          id="gender"
          label="Jenis Kelamin"
          placeholder="Pilih Jenis Kelamin"
          :options="genderOptions"
          :error="errors?.gender"
          required
        />

        <SelectField
          v-model="form.jabatan_id"
          id="jabatan_id"
          label="Jabatan Pegawai"
          placeholder="Pilih Jabatan"
          :options="jabatanOptions"
          :error="errors?.jabatan_id"
          required
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SelectField
          v-model="form.status_pegawai"
          id="status_pegawai"
          label="Status Kepegawaian"
          placeholder="Pilih Status Kepegawaian"
          :options="statusPegawaiOptions"
          :error="errors?.status_pegawai"
          required
        />

        <SelectField
          v-model="form.status_aktif"
          id="status_aktif"
          label="Status Keaktifan"
          placeholder="Pilih Status Keaktifan"
          :options="statusAktifOptions"
          :error="errors?.status_aktif"
          required
        />
      </div>

      <hr class="border-gray-200" />
      <h3 class="text-xs font-bold uppercase tracking-wider text-gray-500">Informasi Akun Login</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.username"
          id="username"
          label="Username"
          placeholder="Masukkan username login unik"
          required
          :errorMessage="errors?.username"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputPassword
          v-model="form.password"
          id="password"
          :label="mode === 'add' ? 'Password' : 'Ganti Password (Opsional)'"
          :placeholder="mode === 'add' ? 'Buat password login' : 'Isi untuk mengganti'"
          :required="mode === 'add'"
          :error="errors?.password"
        />
        <InputPassword
          v-model="form.konf_password"
          id="konf_password"
          label="Konfirmasi Password"
          :placeholder="mode === 'add' ? 'Ketik ulang password' : 'Ketuk ulang password baru'"
          :required="mode === 'add'"
          :error="errors?.konf_password"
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
