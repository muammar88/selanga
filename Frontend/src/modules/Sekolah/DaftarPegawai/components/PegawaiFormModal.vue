<script setup lang="ts">
import InputPassword from '@/components/Form/InputPassword.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { useNotification } from '@/composables/useNotification';
import { pegawaiService } from '@/service/sekolah/pegawai';
import { computed, onUnmounted, ref, watch } from 'vue';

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

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const errors = ref<Record<string, string>>({});
const form = ref(defaultForm());
const jabatanOptions = ref<Array<{ id: number | string; name: string }>>([]);
const isFetching = ref(false);
const isSubmitting = ref(false);
const selectedPhoto = ref<File | null>(null);
const photoPreview = ref('');
const existingPhoto = ref('');
const removePhoto = ref(false);
const photoError = ref('');
const photoInputVersion = ref(0);
let loadSequence = 0;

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

const avatarPreview = computed(() => (removePhoto.value ? '' : photoPreview.value));

function defaultForm() {
  return {
    name: '',
    nip: '',
    jabatan_id: '' as string | number,
    gender: '',
    status_pegawai: '',
    status_aktif: '',
    username: '',
    password: '',
    konf_password: '',
  };
}

function revokePreview() {
  if (photoPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(photoPreview.value);
  }
}

function resetPhotoState() {
  revokePreview();
  selectedPhoto.value = null;
  photoPreview.value = '';
  existingPhoto.value = '';
  removePhoto.value = false;
  photoError.value = '';
  photoInputVersion.value += 1;
}

function resetForm() {
  form.value = defaultForm();
  errors.value = {};
  resetPhotoState();
}

async function fetchJabatanOptions() {
  const response = await pegawaiService.getJabatanSekolahOptions();
  jabatanOptions.value = Array.isArray(response.data) ? response.data : [];
}

function applyInitialPhoto(photo?: string | null) {
  existingPhoto.value = photo?.trim() || '';
  photoPreview.value = existingPhoto.value;
  removePhoto.value = false;
}

async function loadFormData() {
  const sequence = ++loadSequence;
  errors.value = {};
  photoError.value = '';
  resetPhotoState();
  isFetching.value = true;
  try {
    await fetchJabatanOptions();
    if (sequence !== loadSequence || !props.show) return;

    if (props.mode === 'edit' && props.initialData?.id) {
      const response = await pegawaiService.getById(String(props.initialData.id));
      if (sequence !== loadSequence || !props.show) return;
      const data = response.data;
      form.value = {
        name: data.name ?? '',
        nip: data.nip ?? '',
        jabatan_id: data.jabatan_id ?? '',
        gender: data.gender ?? '',
        status_pegawai: data.status_pegawai ?? '',
        status_aktif: data.status_aktif ?? '',
        username: data.username ?? '',
        password: '',
        konf_password: '',
      };
      applyInitialPhoto(data.photo);
    } else if (sequence === loadSequence) {
      form.value = defaultForm();
      resetPhotoState();
    }
  } catch (error: any) {
    if (sequence !== loadSequence || !props.show) return;
    if (props.mode === 'edit' && props.initialData) {
      form.value = {
        ...defaultForm(),
        name: props.initialData.name ?? '',
        nip: props.initialData.nip ?? '',
        jabatan_id: props.initialData.jabatan_id ?? '',
        gender: props.initialData.gender ?? '',
        status_pegawai: props.initialData.status_pegawai ?? '',
        status_aktif: props.initialData.status_aktif ?? '',
        username: props.initialData.username ?? '',
      };
      applyInitialPhoto(props.initialData.photo);
    }
    displayNotification(
      error.response?.data?.message ||
        'Sebagian data pegawai belum dapat dimuat. Periksa kembali sebelum menyimpan.',
      'error',
    );
  } finally {
    if (sequence === loadSequence) isFetching.value = false;
  }
}

watch(
  () => [props.show, props.initialData?.id, props.mode],
  ([isShow]) => {
    loadSequence += 1;
    if (isShow) {
      void loadFormData();
    } else {
      resetForm();
    }
  },
);

function clearSelectedPhoto() {
  if (!selectedPhoto.value) return;
  revokePreview();
  selectedPhoto.value = null;
  photoPreview.value = removePhoto.value ? '' : existingPhoto.value;
  photoInputVersion.value += 1;
  photoError.value = '';
}

function cancelRemovePhoto() {
  removePhoto.value = false;
  photoPreview.value = existingPhoto.value;
  photoError.value = '';
}

function markPhotoForRemoval() {
  if (selectedPhoto.value) {
    clearSelectedPhoto();
  }
  removePhoto.value = true;
  photoPreview.value = '';
  photoError.value = '';
  photoInputVersion.value += 1;
}

function onPhotoSelected(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  if (!PHOTO_TYPES.has(file.type)) {
    photoError.value = 'Foto harus berformat JPEG, PNG, atau WebP.';
    target.value = '';
    return;
  }
  if (file.size > MAX_PHOTO_BYTES) {
    photoError.value = 'Ukuran foto maksimal 5 MiB.';
    target.value = '';
    return;
  }

  revokePreview();
  selectedPhoto.value = file;
  removePhoto.value = false;
  photoPreview.value = URL.createObjectURL(file);
  photoError.value = '';
}

function validateForm() {
  const nextErrors: Record<string, string> = {};
  if (!form.value.name.trim()) {
    nextErrors.name = 'Nama pegawai tidak boleh kosong.';
  }
  if (!form.value.jabatan_id) {
    nextErrors.jabatan_id = 'Pilih jabatan pegawai.';
  }
  if (!form.value.username.trim()) {
    nextErrors.username = 'Username tidak boleh kosong.';
  }
  if (!form.value.gender) {
    nextErrors.gender = 'Pilih jenis kelamin pegawai.';
  }
  if (!form.value.status_pegawai) {
    nextErrors.status_pegawai = 'Pilih status pegawai.';
  }
  if (!form.value.status_aktif) {
    nextErrors.status_aktif = 'Pilih status aktif pegawai.';
  }
  if (props.mode === 'add' && !form.value.password) {
    nextErrors.password = 'Password tidak boleh kosong pada pegawai baru.';
  }
  if (form.value.password && form.value.password.length < 6) {
    nextErrors.password = 'Password tidak boleh lebih kecil dari 6 karakter.';
  }
  if (form.value.password !== form.value.konf_password) {
    nextErrors.konf_password = 'Konfirmasi password tidak sama dengan password.';
  }
  if (selectedPhoto.value && removePhoto.value) {
    photoError.value = 'Pilih salah satu: ganti foto atau hapus foto.';
  }
  errors.value = nextErrors;
  return !Object.keys(nextErrors).length && !photoError.value;
}

function buildPayload() {
  const payload = new FormData();
  payload.append('name', form.value.name.trim());
  payload.append('username', form.value.username.trim());
  payload.append('nip', form.value.nip.trim());
  payload.append('jabatan_id', String(Number(form.value.jabatan_id)));
  payload.append('gender', form.value.gender);
  payload.append('status_pegawai', form.value.status_pegawai);
  payload.append('status_aktif', form.value.status_aktif);
  if (form.value.password) payload.append('password', form.value.password);
  if (selectedPhoto.value) payload.append('photo', selectedPhoto.value);
  if (removePhoto.value) payload.append('remove_photo', 'true');
  return payload;
}

async function handleSubmit() {
  if (isSubmitting.value || !validateForm()) return;
  isSubmitting.value = true;
  try {
    const payload = buildPayload();
    if (props.mode === 'add') {
      await pegawaiService.create(payload);
      displayNotification('Pegawai baru berhasil ditambahkan', 'success');
    } else {
      await pegawaiService.update(String(props.initialData.id), payload);
      displayNotification('Data pegawai berhasil diperbarui', 'success');
    }
    emit('close');
  } catch (error: any) {
    const message = error.response?.data?.message || 'Gagal menyimpan data pegawai';
    displayNotification(Array.isArray(message) ? message.join(' ') : message, 'error');
  } finally {
    isSubmitting.value = false;
  }
}

function closeModal() {
  if (!isSubmitting.value) {
    emit('close');
  }
}

onUnmounted(revokePreview);
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Pegawai Baru' : 'Edit Data Pegawai'"
    :loading="loading || isFetching || isSubmitting"
    :submit-label="mode === 'add' ? 'Tambahkan Pegawai' : 'Perbarui Perubahan'"
    @close="closeModal"
    @cancel="closeModal"
    @submit="handleSubmit"
  >
    <div v-if="isFetching" class="flex items-center justify-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <section aria-labelledby="pegawai-photo-label">
        <label id="pegawai-photo-label" class="mb-2 block text-sm font-medium text-gray-700">
          Foto Pegawai
          <span class="font-normal text-gray-500">(Opsional)</span>
        </label>
        <div
          class="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4"
        >
          <PegawaiAvatar :name="form.name" :photo="avatarPreview" :size="88" decorative />
          <div class="min-w-[180px] flex-1 space-y-2">
            <input
              :id="`pegawai-photo-${photoInputVersion}`"
              :key="photoInputVersion"
              class="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              :disabled="isSubmitting"
              @change="onPhotoSelected"
            />
            <div class="flex flex-wrap gap-2">
              <label
                :for="`pegawai-photo-${photoInputVersion}`"
                class="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 focus-within:ring-2 focus-within:ring-blue-500"
              >
                {{ selectedPhoto ? 'Ganti pilihan foto' : 'Pilih foto' }}
              </label>
              <button
                v-if="selectedPhoto"
                type="button"
                class="min-h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                @click="clearSelectedPhoto"
              >
                Batal pilih
              </button>
              <button
                v-if="existingPhoto && !removePhoto"
                type="button"
                class="min-h-10 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
                @click="markPhotoForRemoval"
              >
                Hapus foto
              </button>
              <button
                v-if="removePhoto"
                type="button"
                class="min-h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                @click="cancelRemovePhoto"
              >
                Batal hapus
              </button>
            </div>
            <p class="text-xs text-gray-500">
              JPEG, PNG, atau WebP. Maksimal 5 MiB. Foto akan diperkecil ke maksimal 512 x 512.
            </p>
            <p
              v-if="selectedPhoto"
              class="truncate text-xs font-medium text-gray-700"
              :title="selectedPhoto.name"
            >
              Dipilih: {{ selectedPhoto.name }}
            </p>
            <p v-if="removePhoto" class="text-xs font-semibold text-rose-700">
              Foto akan dihapus setelah perubahan disimpan.
            </p>
            <p v-if="photoError" class="text-sm text-red-600">
              {{ photoError }}
            </p>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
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

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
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

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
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

      <InputText
        v-model="form.username"
        id="username"
        label="Username"
        placeholder="Masukkan username login unik"
        required
        :errorMessage="errors?.username"
      />

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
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
          :placeholder="mode === 'add' ? 'Ketik ulang password' : 'Ketik ulang password baru'"
          :required="mode === 'add'"
          :error="errors?.konf_password"
        />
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
