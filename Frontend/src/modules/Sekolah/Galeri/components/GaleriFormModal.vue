<script setup lang="ts">
import InputFileGalleryList, { GalleryPhotoItem } from '@/components/Form/InputFileGalleryList.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { galeriService } from '@/service/sekolah/galeri';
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
}>();

const errors = ref<Record<string, string>>({});
const deletedPhotoIds = ref<number[]>([]);

const defaultForm = () => ({
  galeri_name: '',
  galeri_desc: '',
  photos: [] as GalleryPhotoItem[],
});

const form = ref(defaultForm());
const isLoading = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
  deletedPhotoIds.value = [];
};

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await galeriService.getById(props.initialData.id);
      const data = response.data;

      const loadedPhotos: GalleryPhotoItem[] = [];
      if (data.imagePhoto && Array.isArray(data.imagePhoto)) {
        data.imagePhoto.forEach((photo: any) => {
          loadedPhotos.push({
            id: photo.id,
            previewUrl: API_URL + photo.file_path,
            name: photo.name || '',
            description: photo.description || '',
          });
        });
      }

      form.value = {
        galeri_name: data.title || '',
        galeri_desc: data.description || '',
        photos: loadedPhotos,
      };
    } catch (error: any) {
      console.error('Gagal mengambil detail:', error);
      form.value = {
        galeri_name: props.initialData.title || '',
        galeri_desc: props.initialData.description || '',
        photos: [],
      };
    } finally {
      isLoading.value = false;
    }
  } else {
    resetForm();
  }
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await loadFormData();
    }
  },
);

const handleDeleteExistingPhoto = (id: number) => {
  if (!deletedPhotoIds.value.includes(id)) {
    deletedPhotoIds.value.push(id);
  }
};

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.galeri_name) {
    errors.value.galeri_name = 'Judul galeri tidak boleh kosong.';
    isValid = false;
  }

  // Cek apakah ada foto yang akan diupload tetapi belum punya nama
  const emptyNamePhotos = form.value.photos.filter((p) => !p.name);
  if (emptyNamePhotos.length > 0) {
    errors.value.photos = 'Semua foto yang dipilih wajib memiliki nama.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) {
    if (errors.value.photos) {
      displayNotification(errors.value.photos, 'error');
    }
    return;
  }

  const formData = new FormData();
  formData.append('galeri_name', form.value.galeri_name);
  formData.append('galeri_desc', form.value.galeri_desc);

  // Proses setiap foto
  form.value.photos.forEach((photo) => {
    if (photo.file) {
      formData.append('photos', photo.file);
      formData.append('photo_names', photo.name || 'Foto');
      formData.append('photo_descs', photo.description || '');
    }
  });

  // Tambahkan foto yang dihapus (hanya untuk mode edit)
  if (props.mode === 'edit' && deletedPhotoIds.value.length > 0) {
    deletedPhotoIds.value.forEach((id) => {
      formData.append('deleted_photo_ids', id.toString());
    });
  }

  isLoading.value = true;
  try {
    if (props.mode === 'add') {
      await galeriService.create(formData);
      displayNotification('Galeri berhasil ditambahkan', 'success');
    } else {
      await galeriService.update(props.initialData.id, formData);
      displayNotification('Galeri berhasil diperbarui', 'success');
    }
    emit('close');
    resetForm();
  } catch (error: any) {
    const errMessage = error.response?.data?.message || 'Gagal menyimpan galeri';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Galeri' : 'Edit Galeri'"
    size="max-w-3xl"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambah Galeri' : 'Simpan Perubahan'"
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
      <LoadingSpinner label="Memuat data..." />
    </div>

    <div v-else class="space-y-6 pb-4">
      <div class="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-4">
        <h3 class="text-sm font-bold text-gray-800 border-b pb-2">Informasi Galeri</h3>
        <InputText
          v-model="form.galeri_name"
          id="galeri_name"
          label="Judul Galeri"
          placeholder="Masukkan judul galeri"
          required
          :error="errors?.galeri_name"
        />

        <TextArea
          v-model="form.galeri_desc"
          id="galeri_desc"
          label="Deskripsi Galeri"
          rows="4"
          placeholder="Berikan keterangan mengenai galeri ini"
          :error="errors?.galeri_desc"
        />
      </div>

      <div class="border-t pt-4 border-gray-200">
        <InputFileGalleryList
          id="photos"
          label="Koleksi Foto"
          button-text="Pilih Beberapa Foto"
          :max-files="0"
          :max-size-per-file="1024"
          v-model="form.photos"
          :error="errors?.photos"
          @delete-existing="handleDeleteExistingPhoto"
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
