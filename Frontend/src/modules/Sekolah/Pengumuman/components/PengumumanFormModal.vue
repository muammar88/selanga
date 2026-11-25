<script setup lang="ts">
import InputDate from '@/components/Form/InputDate.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import TextArea from '@/components/Form/TextArea.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { pengumumanService } from '@/service/sekolah/pengumuman';
import { ref, watch } from 'vue';

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData?: any;
  loading: boolean;
}>();

const emit = defineEmits(['close', 'success']);

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const errors = ref<Record<string, string>>({});
const isLoadingData = ref(false);

const defaultForm = () => ({
  title: '',
  icon: 'IconBell',
  content: '',
  date_label: '',
  status: 'DRAFT',
  expiry_at: '',
});

const form = ref(defaultForm());

const statusOptions = [
  { id: 'DRAFT', name: 'Draft' },
  { id: 'PUBLISHED', name: 'Published' },
  { id: 'ARCHIVED', name: 'Archived' },
];

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      if (props.mode === 'edit' && props.initialData) {
        form.value = {
          title: props.initialData.title || '',
          icon: props.initialData.icon || 'IconBell',
          content: props.initialData.content || '',
          date_label: props.initialData.date_label || '',
          status: props.initialData.status || 'DRAFT',
          expiry_at: props.initialData.expiry_at ? props.initialData.expiry_at.split('T')[0] : '',
        };
      } else {
        resetForm();
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.title.trim()) {
    errors.value.title = 'Judul pengumuman tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  try {
    const payload = { ...form.value };
    if (!payload.expiry_at) delete (payload as any).expiry_at;

    if (props.mode === 'add') {
      await pengumumanService.create(payload);
      displayNotification('Pengumuman berhasil ditambahkan', 'success');
    } else {
      await pengumumanService.update(props.initialData.id, payload);
      displayNotification('Pengumuman berhasil diperbarui', 'success');
    }
    emit('success');
    emit('close');
    resetForm();
  } catch (error) {
    console.error('Error submitting pengumuman:', error);
    displayNotification('Gagal menyimpan pengumuman', 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Pengumuman Baru' : 'Edit Pengumuman'"
    size="max-w-2xl"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Simpan Pengumuman' : 'Perbarui Pengumuman'"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data..." />
    </div>
    <div v-else class="space-y-5">
      <InputText
        v-model="form.title"
        id="pengumuman-title"
        label="Judul Pengumuman"
        placeholder="Masukkan judul pengumuman"
        required
        :errorMessage="errors?.title"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.icon"
          id="pengumuman-icon"
          label="Icon (Tabler Name)"
          placeholder="IconBell, IconInfoCircle, dll"
        />
        <SelectField
          v-model="form.status"
          id="pengumuman-status"
          label="Status"
          :options="statusOptions"
          required
          :error="errors?.status"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.date_label"
          id="pengumuman-date-label"
          label="Label Tanggal (Opsional)"
          placeholder="Contoh: 12 Mei 2026"
        />
        <InputDate
          v-model="form.expiry_at"
          id="pengumuman-expiry"
          label="Tanggal Kadaluarsa (Opsional)"
        />
      </div>

      <TextArea
        v-model="form.content"
        id="pengumuman-content"
        label="Isi Pengumuman"
        placeholder="Tuliskan isi pengumuman di sini..."
        :rows="5"
        :error="errors?.content"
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
