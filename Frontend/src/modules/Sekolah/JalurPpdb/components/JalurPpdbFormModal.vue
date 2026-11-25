<script setup lang="ts">
import { ref, watch } from 'vue';
import { useNotification } from '@/composables/useNotification';
import { jalurPpdbService } from '@/service/sekolah/jalur_ppdb';
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';

type JalurPpdb = {
  id: number;
  name: string;
  tag: string | null;
  tag_type: string | null;
  icon: string | null;
  description: string | null;
  kuota: number | null;
  persen: string | null;
  featured: boolean;
};

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: JalurPpdb | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'success'): void;
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const errors = ref<Record<string, string>>({});
const isLoading = ref(false);

const defaultForm = () => ({
  name: '',
  tag: '',
  tag_type: '',
  icon: '',
  description: '',
  kuota: null as number | null,
  persen: '',
  featured: false,
});

const form = ref(defaultForm());

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const loadFormData = () => {
  if (props.mode === 'edit' && props.initialData) {
    form.value = {
      name: props.initialData.name ?? '',
      tag: props.initialData.tag ?? '',
      tag_type: props.initialData.tag_type ?? '',
      icon: props.initialData.icon ?? '',
      description: props.initialData.description ?? '',
      kuota: props.initialData.kuota ?? null,
      persen: props.initialData.persen ?? '',
      featured: props.initialData.featured ?? false,
    };
  } else {
    resetForm();
  }
};

watch(
  () => props.show,
  (isShow) => {
    if (isShow) {
      loadFormData();
    } else {
      resetForm();
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.name.trim()) {
    errors.value.name = 'Nama jalur tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload: any = {
    name: form.value.name,
    tag: form.value.tag || null,
    tag_type: form.value.tag_type || null,
    icon: form.value.icon || null,
    description: form.value.description || null,
    kuota: form.value.kuota !== null ? Number(form.value.kuota) : null,
    persen: form.value.persen || null,
    featured: form.value.featured,
  };

  isLoading.value = true;
  try {
    if (props.mode === 'add') {
      await jalurPpdbService.create(payload);
      displayNotification('Jalur PPDB berhasil ditambahkan', 'success');
    } else {
      await jalurPpdbService.update(props.initialData!.id, payload);
      displayNotification('Jalur PPDB berhasil diperbarui', 'success');
    }

    emit('success');
    emit('close');
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data jalur PPDB';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Jalur PPDB Baru' : 'Edit Jalur PPDB'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Jalur' : 'Perbarui Perubahan'"
    @close="emit('close')"
    @cancel="emit('close')"
    size="max-w-xl"
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Memuat data..." />
    </div>

    <div v-else class="space-y-4">
      <!-- Nama Jalur -->
      <InputText
        v-model="form.name"
        id="jalur-name"
        label="Nama Jalur"
        placeholder="Contoh: Jalur Prestasi"
        required
        :errorMessage="errors?.name"
      />

      <!-- Deskripsi -->
      <div class="space-y-1.5">
        <label for="jalur-description" class="block text-sm font-medium text-gray-700">
          Deskripsi
        </label>
        <textarea
          id="jalur-description"
          v-model="form.description"
          rows="3"
          placeholder="Tulis deskripsi singkat tentang jalur ini..."
          class="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-[#455494] focus:ring-1 focus:ring-[#455494] outline-none"
        ></textarea>
      </div>

      <!-- Tag & Tag Type -->
      <div class="grid grid-cols-2 gap-4">
        <InputText v-model="form.tag" id="jalur-tag" label="Tag" placeholder="Contoh: Baru" />
        <InputText
          v-model="form.tag_type"
          id="jalur-tag-type"
          label="Tipe Tag"
          placeholder="Contoh: success, warning"
        />
      </div>

      <!-- Kuota & Persen -->
      <div class="grid grid-cols-2 gap-4">
        <div class="space-y-1.5">
          <label for="jalur-kuota" class="block text-sm font-medium text-gray-700"> Kuota </label>
          <input
            id="jalur-kuota"
            v-model.number="form.kuota"
            type="number"
            min="0"
            placeholder="Contoh: 50"
            class="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-[#455494] focus:ring-1 focus:ring-[#455494] outline-none"
          />
        </div>
        <InputText
          v-model="form.persen"
          id="jalur-persen"
          label="Persentase"
          placeholder="Contoh: 20%"
        />
      </div>

      <!-- Icon -->
      <InputText
        v-model="form.icon"
        id="jalur-icon"
        label="Icon (emoji atau kode)"
        placeholder="Contoh: 🏆"
      />

      <!-- Featured Toggle -->
      <div class="flex items-center gap-3 pt-1">
        <button
          type="button"
          @click="form.featured = !form.featured"
          :class="[
            'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none',
            form.featured ? 'school-theme-accent-bg' : 'bg-gray-200',
          ]"
          :id="'jalur-featured'"
        >
          <span
            :class="[
              'inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow',
              form.featured ? 'translate-x-6' : 'translate-x-1',
            ]"
          />
        </button>
        <label
          for="jalur-featured"
          class="text-sm font-medium text-gray-700 cursor-pointer"
          @click="form.featured = !form.featured"
        >
          Tampilkan sebagai jalur unggulan
        </label>
      </div>
    </div>
  </BaseFormModal>

  <!-- Notification -->
  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>

<style scoped>
.school-theme-accent-bg {
  background: var(--school-secondary);
  color: var(--school-on-secondary);
}
</style>
