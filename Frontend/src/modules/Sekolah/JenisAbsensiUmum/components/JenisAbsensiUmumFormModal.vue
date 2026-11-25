<script setup lang="ts">
import InputCheckbox from '@/components/Form/InputCheckbox.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import {
  jenisAbsensiUmumService,
  type JenisAbsensiUmum,
  type JenisAbsensiUmumCreatePayload,
  type JenisAbsensiUmumUpdatePayload,
} from '@/service/sekolah/jenis_absensi_umum';
import { computed, ref, watch } from 'vue';
import { getApiErrorMessage, normalizeJenisAbsensiUmumName } from '../jenis-absensi-umum.utils';

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: JenisAbsensiUmum | null;
}>();

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'saved', message: string): void;
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const emptyForm = () => ({
  name: '',
  description: '',
  is_active: true,
});

const form = ref(emptyForm());
const errors = ref<Record<string, string>>({});
const isSubmitting = ref(false);
const descriptionLength = computed(() => form.value.description.trim().length);

function hydrateForm() {
  if (props.mode === 'edit' && props.initialData) {
    form.value = {
      name: props.initialData.name ?? '',
      description: props.initialData.description ?? '',
      is_active: props.initialData.is_active ?? true,
    };
  } else {
    form.value = emptyForm();
  }

  errors.value = {};
  isSubmitting.value = false;
  hideNotification();
}

watch(
  () => [props.show, props.mode, props.initialData] as const,
  ([show]) => {
    if (show) {
      hydrateForm();
    }
  },
  { immediate: true },
);

function validateForm(): boolean {
  const nextErrors: Record<string, string> = {};
  const normalizedName = normalizeJenisAbsensiUmumName(form.value.name);
  const normalizedDescription = form.value.description.trim();

  if (!normalizedName) {
    nextErrors.name = 'Nama jenis absensi umum wajib diisi.';
  } else if (normalizedName.length > 100) {
    nextErrors.name = 'Nama jenis absensi umum maksimal 100 karakter.';
  }

  if (normalizedDescription.length > 1000) {
    nextErrors.description = 'Deskripsi maksimal 1000 karakter.';
  }

  errors.value = nextErrors;
  return Object.keys(nextErrors).length === 0;
}

async function handleSubmit() {
  if (isSubmitting.value || !validateForm()) {
    return;
  }

  const name = normalizeJenisAbsensiUmumName(form.value.name);
  const description = form.value.description.trim() || null;
  const successMessage =
    props.mode === 'add'
      ? 'Jenis absensi umum berhasil ditambahkan.'
      : 'Jenis absensi umum berhasil diperbarui.';

  isSubmitting.value = true;
  try {
    if (props.mode === 'add') {
      const payload: JenisAbsensiUmumCreatePayload = {
        name,
        description,
        is_active: form.value.is_active,
      };
      await jenisAbsensiUmumService.create(payload);
    } else if (props.initialData) {
      const payload: JenisAbsensiUmumUpdatePayload = {
        name,
        description,
        is_active: form.value.is_active,
      };
      await jenisAbsensiUmumService.update(props.initialData.id, payload);
    }

    emit('saved', successMessage);
  } catch (error) {
    const message = getApiErrorMessage(error, 'Gagal menyimpan jenis absensi umum.');
    errors.value = { server: message };
    displayNotification(message, 'error');
  } finally {
    isSubmitting.value = false;
  }
}

function closeModal() {
  if (!isSubmitting.value) {
    emit('close');
  }
}
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Jenis Absensi Umum' : 'Edit Jenis Absensi Umum'"
    size="max-w-xl"
    :loading="isSubmitting"
    :submit-label="mode === 'add' ? 'Tambah' : 'Simpan Perubahan'"
    @close="closeModal"
    @cancel="closeModal"
    @submit="handleSubmit"
  >
    <div class="space-y-5">
      <div
        v-if="errors.server"
        class="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        role="alert"
      >
        {{ errors.server }}
      </div>

      <InputText
        v-model="form.name"
        id="jenis-absensi-umum-name"
        label="Nama Jenis Absensi"
        placeholder="Contoh: Upacara Senin"
        required
        :error="errors.name"
        :disabled="isSubmitting"
      />

      <TextArea
        v-model="form.description"
        id="jenis-absensi-umum-description"
        label="Deskripsi"
        placeholder="Jelaskan kegiatan absensi ini (opsional)"
        :rows="4"
        :error="errors.description"
        :note="`${descriptionLength}/1000 karakter`"
      />

      <InputCheckbox
        v-model="form.is_active"
        id="jenis-absensi-umum-active"
        :label_status="false"
        text="Aktif"
        :disabled="isSubmitting"
        :error="errors.is_active"
      />
      <p class="-mt-4 text-xs text-gray-500">
        Jenis nonaktif tetap tersimpan dan dapat diaktifkan kembali.
      </p>
    </div>
  </BaseFormModal>

  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message="notificationMessage"
    @close="hideNotification"
  />
</template>
