<script setup lang="ts">
import InputDate from '@/components/Form/InputDate.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { orangTuaWaliService } from '@/service/sekolah/orang_tua_wali';
import { siswaService } from '@/service/sekolah/siswa';
import { ref, watch } from 'vue';

const API_URL = import.meta.env.VITE_API_URL;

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
  (e: 'success'): void;
}>();

const errors = ref<Record<string, string>>({});

interface SiswaForm {
  name: string;
  nis: string;
  gender: string;
  birth_place: string;
  birth_date: string;
  parent_id: string | number;
  kelas_id: string | number;
  level: string | number;
  status_siswa: string;
  tahun_ajaran_id: number;
  photo: File | null;
}

const defaultForm = (): SiswaForm => ({
  name: '',
  nis: '',
  gender: '',
  birth_place: '',
  birth_date: '',
  parent_id: '',
  kelas_id: '',
  level: '',
  status_siswa: 'aktif',
  tahun_ajaran_id: 1, // Default or fetch latest
  photo: null,
});

const form = ref<SiswaForm>(defaultForm());
const parentOptions = ref([]);
const kelasOptions = ref([]);
const isLoading = ref(false);
const photoPreview = ref<string | null>(null);

const genderOptions = [
  { id: 'laki_laki', name: 'Laki-Laki' },
  { id: 'perempuan', name: 'Perempuan' },
];

const statusSiswaOptions = [
  { id: 'aktif', name: 'Aktif' },
  { id: 'lulus', name: 'Lulus' },
  { id: 'pindah', name: 'Pindah' },
  { id: 'keluar', name: 'Keluar' },
];

const levelOptions = [
  { id: 1, name: 'Tingkat 1' },
  { id: 2, name: 'Tingkat 2' },
  { id: 3, name: 'Tingkat 3' },
  { id: 4, name: 'Tingkat 4' },
  { id: 5, name: 'Tingkat 5' },
  { id: 6, name: 'Tingkat 6' },
  { id: 7, name: 'Tingkat 7' },
  { id: 8, name: 'Tingkat 8' },
  { id: 9, name: 'Tingkat 9' },
  { id: 10, name: 'Tingkat 10' },
  { id: 11, name: 'Tingkat 11' },
  { id: 12, name: 'Tingkat 12' },
];

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const fetchOptionsData = async () => {
  try {
    isLoading.value = true;
    const [parents, classes] = await Promise.all([
      orangTuaWaliService.getOptions(),
      daftarKelasService.getOptions(),
    ]);
    parentOptions.value = parents.data;
    kelasOptions.value = classes.data;
  } catch (error) {
    console.error('Gagal mengambil data opsi:', error);
  } finally {
    isLoading.value = false;
  }
};

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await siswaService.getById(props.initialData.id);
      const data = response.data;

      form.value = {
        name: data.name ?? '',
        nis: data.nis ?? '',
        gender: data.gender ?? '',
        birth_place: data.birth_place ?? '',
        birth_date: data.birth_date ? data.birth_date.split('T')[0] : '',
        parent_id: data.parent_id ?? '',
        kelas_id: data.kelas_id ?? '',
        level: data.level ?? '',
        status_siswa: data.status ?? 'aktif',
        tahun_ajaran_id: data.tahun_ajaran_id ?? 1,
        photo: null,
      };
      photoPreview.value = data.photo ? `${API_URL}${data.photo}` : null;
    } catch (error) {
      console.error('Gagal mengambil detail siswa:', error);
    } finally {
      isLoading.value = false;
    }
  } else {
    resetForm();
    photoPreview.value = null;
  }
};

watch(
  () => form.value.photo,
  (newFile) => {
    if (newFile instanceof File) {
      photoPreview.value = URL.createObjectURL(newFile);
    }
  },
);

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
  errors.value = {};

  if (!form.value.name) {
    errors.value.name = 'Nama siswa wajib diisi.';
    isValid = false;
  }
  if (!form.value.gender) {
    errors.value.gender = 'Pilih jenis kelamin.';
    isValid = false;
  }
  if (!form.value.parent_id) {
    errors.value.parent_id = 'Pilih orang tua / wali.';
    isValid = false;
  }
  if (!form.value.level) {
    errors.value.level = 'Pilih tingkat / level.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const formData = new FormData();
  formData.append('name', form.value.name);
  formData.append('nis', form.value.nis || '');
  formData.append('gender', form.value.gender);
  formData.append('birth_place', form.value.birth_place || '');
  formData.append('birth_date', form.value.birth_date || '');
  formData.append('parent_id', String(form.value.parent_id));
  formData.append('level', String(form.value.level));
  formData.append('status_siswa', form.value.status_siswa);
  formData.append('tahun_ajaran_id', String(form.value.tahun_ajaran_id));

  if (form.value.kelas_id) {
    formData.append('kelas_id', String(form.value.kelas_id));
  }

  if (form.value.photo instanceof File) {
    formData.append('photo', form.value.photo);
  }

  isLoading.value = true;
  try {
    if (props.mode === 'add') {
      await siswaService.create(formData);
      displayNotification('Siswa baru berhasil ditambahkan', 'success');
    } else {
      await siswaService.update(props.initialData.id, formData);
      displayNotification('Data siswa berhasil diperbarui', 'success');
    }

    emit('success');
    emit('close');
    resetForm();
  } catch (error: any) {
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data siswa';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Siswa Baru' : 'Edit Data Siswa'"
    :loading="loading || isLoading"
    :size="'max-w-3xl'"
    :submit-label="mode === 'add' ? 'Tambahkan Siswa' : 'Simpan Perubahan'"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Memuat data..." />
    </div>

    <div v-else class="space-y-8">
      <!-- Photo Section -->
      <div
        class="flex flex-col items-center justify-center space-y-4 py-2 border-b border-gray-100 pb-8"
      >
        <div class="relative group">
          <div
            class="w-32 h-32 rounded-2xl bg-indigo-50 flex items-center justify-center overflow-hidden border-4 border-white shadow-xl shadow-indigo-100/50 transition-all duration-300 group-hover:shadow-indigo-200"
          >
            <img v-if="photoPreview" :src="photoPreview" class="w-full h-full object-cover" />
            <div v-else class="flex flex-col items-center text-indigo-300">
              <font-awesome-icon icon="fa-solid fa-user" class="text-4xl mb-2" />
              <span class="text-[10px] font-bold uppercase tracking-widest">No Photo</span>
            </div>
          </div>
          <div
            class="absolute -bottom-2 -right-2 w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg border-2 border-white cursor-pointer hover:bg-indigo-700 transition-colors"
          >
            <font-awesome-icon icon="fa-solid fa-camera" class="text-sm" />
            <input
              type="file"
              class="absolute inset-0 opacity-0 cursor-pointer"
              @change="(e: any) => (form.photo = e.target.files[0])"
              accept="image/*"
            />
          </div>
        </div>
        <div class="text-center">
          <h3 class="text-sm font-bold text-gray-800">Foto Profil</h3>
          <p class="text-xs text-gray-400">Format JPG/PNG, Maks. 2MB</p>
        </div>
      </div>

      <!-- Main Fields Container -->
      <div class="space-y-8">
        <!-- Section: Data Pribadi -->
        <div class="space-y-4">
          <div class="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
            <h4 class="text-xs font-black uppercase tracking-widest text-indigo-600">
              Informasi Pribadi
            </h4>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <InputText
              v-model="form.name"
              id="name"
              label="Nama Lengkap"
              placeholder="Masukkan nama lengkap siswa"
              required
              :errorMessage="errors.name"
            />

            <InputText
              v-model="form.nis"
              id="nis"
              label="NIS (Opsional)"
              placeholder="Nomor Induk Siswa"
              :errorMessage="errors.nis"
            />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SelectField
              v-model="form.gender"
              id="gender"
              label="Jenis Kelamin"
              placeholder="Pilih"
              :options="genderOptions"
              required
              :error="errors.gender"
            />

            <div class="grid grid-cols-2 gap-3">
              <InputText
                v-model="form.birth_place"
                id="birth_place"
                label="Tempat Lahir"
                placeholder="Kota"
              />
              <InputDate v-model="form.birth_date" id="birth_date" label="Tgl Lahir" />
            </div>
          </div>
        </div>

        <!-- Section: Data Akademik -->
        <div class="space-y-4">
          <div class="flex items-center gap-2 border-l-4 border-emerald-500 pl-3">
            <h4 class="text-xs font-black uppercase tracking-widest text-emerald-600">
              Informasi Akademik
            </h4>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SelectField
              v-model="form.level"
              id="level"
              label="Tingkat"
              placeholder="Pilih"
              :options="levelOptions"
              required
              :error="errors.level"
            />

            <SelectField
              v-model="form.kelas_id"
              id="kelas_id"
              label="Kelas"
              placeholder="Pilih Kelas"
              :options="kelasOptions"
            />

            <SelectField
              v-model="form.status_siswa"
              id="status_siswa"
              label="Status"
              :options="statusSiswaOptions"
              required
            />
          </div>
        </div>

        <!-- Section: Orang Tua -->
        <div class="space-y-4">
          <div class="flex items-center gap-2 border-l-4 border-amber-500 pl-3">
            <h4 class="text-xs font-black uppercase tracking-widest text-amber-600">Orang Tua</h4>
          </div>
          <SelectFieldCustom
            v-model="form.parent_id"
            id="parent_id"
            label="Nama Orang Tua / Wali"
            placeholder="Cari & Pilih Orang Tua"
            :options="parentOptions"
            required
            :error="errors.parent_id"
          />
        </div>
      </div>
    </div>
  </BaseFormModal>

  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>
