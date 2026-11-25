<script setup lang="ts">
import InputCKEditor from '@/components/Form/InputCKEditor.vue';
import InputDate from '@/components/Form/InputDate.vue';
import InputFile from '@/components/Form/InputFile.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import SelectFieldTags from '@/components/Form/SelectFieldTags.vue';
import TextArea from '@/components/Form/TextArea.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { API_URL } from '@/config/config';
import { daftarBeritaService } from '@/service/sekolah/daftar_berita';
import { onMounted, ref, watch } from 'vue';

// Components
import Confirmation from '@/components/Modal/Confirmation.vue';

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

const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm, cancel } =
  useConfirmation();

const errors = ref<Record<string, string>>({});
const tagInput = ref('');
const isLoadingData = ref(false);
const availableTags = ref<any[]>([]);

const fetchAvailableTags = async () => {
  isLoadingData.value = true;
  try {
    const response = await daftarBeritaService.getTags();
    // Jika backend return { data: [...] }
    const tags = Array.isArray(response) ? response : response.data || [];

    availableTags.value = tags.map((tag: any) => ({
      name: tag.name,
      value: tag.id,
    }));
  } catch (error) {
    console.error('Gagal mengambil tags:', error);
  } finally {
    isLoadingData.value = false;
  }
};

onMounted(() => {
  fetchAvailableTags();
});

const defaultForm = () => ({
  title: '',
  content: '',
  excerpt: '',
  thumbnail: null as File | string | null,
  author: '',
  status: 'DRAFT',
  tags: [] as (string | number)[],
  is_unggulan: false,
  published_at: '',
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
  tagInput.value = '';
};

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      fetchAvailableTags();
      if (props.mode === 'edit' && props.initialData) {
        form.value = {
          title: props.initialData.title || '',
          content: props.initialData.content || '',
          excerpt: props.initialData.excerpt || '',
          thumbnail: props.initialData.thumbnail || null, // existing filename
          author: props.initialData.author || '',
          status: props.initialData.status || 'DRAFT',
          tags: props.initialData.berita_tags?.map((bt: any) => bt.tag_id) || [],
          is_unggulan: props.initialData.is_unggulan || false,
          published_at: props.initialData.published_at
            ? props.initialData.published_at.split('T')[0]
            : '',
        };
      } else {
        resetForm();
      }
    }
  },
);

const handleFileSelected = (file: File | null) => {
  form.value.thumbnail = file;
};

const addTag = () => {
  const tag = tagInput.value.trim();
  if (tag && !form.value.tags.includes(tag)) {
    form.value.tags.push(tag);
    tagInput.value = '';
  }
};

const removeTag = (index: number) => {
  form.value.tags.splice(index, 1);
};

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.title.trim()) {
    errors.value.title = 'Judul berita tidak boleh kosong.';
    isValid = false;
  }

  if (!form.value.content.trim()) {
    errors.value.content = 'Konten berita tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  // Jika is_unggulan dicentang, beri konfirmasi bahwa ini akan menggeser berita lain
  if (form.value.is_unggulan && (!props.initialData || !props.initialData.is_unggulan)) {
    displayConfirmation(
      'Konfirmasi Berita Unggulan',
      'Menjadikan berita ini unggulan mungkin akan menggeser berita unggulan terlama. Lanjutkan?',
      async () => {
        await processSubmit();
      },
    );
  } else {
    await processSubmit();
  }
};

const processSubmit = async () => {
  try {
    if (props.mode === 'add') {
      await daftarBeritaService.create(form.value);
      displayNotification('Berita berhasil ditambahkan', 'success');
    } else {
      await daftarBeritaService.update(props.initialData.id, form.value);
      displayNotification('Berita berhasil diperbarui', 'success');
    }
    emit('success');
    emit('close');
    resetForm();
  } catch (error) {
    console.error('Error submitting berita:', error);
    displayNotification('Gagal menyimpan berita', 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Berita Baru' : 'Edit Berita'"
    size="max-w-4xl"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Simpan Berita' : 'Perbarui Berita'"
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
        id="berita-title"
        label="Judul Berita"
        placeholder="Masukkan judul berita"
        required
        :errorMessage="errors?.title"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.author"
          id="berita-author"
          label="Penulis"
          placeholder="Masukkan nama penulis"
        />
        <SelectField
          v-model="form.status"
          id="berita-status"
          label="Status"
          :options="statusOptions"
          required
          :error="errors?.status"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputDate
          v-model="form.published_at"
          id="berita-published-at"
          label="Tanggal Publikasi"
          :note="
            form.status === 'PUBLISHED' && !form.published_at
              ? 'Akan otomatis diset ke hari ini jika dikosongkan'
              : ''
          "
        />
        <div class="flex flex-col gap-1 pt-8">
          <label for="is_unggulan" class="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              id="is_unggulan"
              v-model="form.is_unggulan"
              class="sr-only peer"
            />
            <div
              class="peer w-11 h-6 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all"
              :class="form.is_unggulan ? 'school-theme-accent-bg' : 'bg-gray-200'"
            ></div>
            <span class="ml-3 text-sm font-medium text-gray-700">Jadikan Berita Unggulan</span>
          </label>
          <p class="text-[11px] text-gray-400 ml-14 italic">* Maksimal 3 berita unggulan.</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-5">
        <InputFile
          label="Thumbnail Berita"
          id="berita-thumbnail"
          accept=".jpg,.jpeg,.png"
          :maxSize="2048"
          :initialFileName="
            mode === 'edit' && typeof form.thumbnail === 'string' ? form.thumbnail : ''
          "
          :initialPreview="
            mode === 'edit' && props.initialData?.thumbnail_url
              ? `${API_URL}${props.initialData.thumbnail_url}`
              : ''
          "
          @file-selected="handleFileSelected"
        />
      </div>

      <TextArea
        v-model="form.excerpt"
        id="berita-excerpt"
        label="Ringkasan (Excerpt)"
        placeholder="Ringkasan singkat berita"
        :rows="3"
        :error="errors?.excerpt"
      />

      <InputCKEditor
        v-model="form.content"
        id="berita-content"
        label="Konten Berita"
        placeholder="Tulis konten berita di sini..."
        required
        :error="errors?.content"
      />

      <div class="border-t border-gray-100 pt-5">
        <SelectFieldTags
          v-model="form.tags"
          id="berita-tags"
          label="Pilih atau Tambah Tag Berita"
          label_status
          :options="availableTags"
          placeholder="Cari tag atau ketik tag baru lalu tekan Enter..."
        />
      </div>
    </div>

    <Confirmation
      :show-confirm-dialog="showConfirmDialog"
      :confirm-title="confirmTitle"
      :confirm-message="confirmMessage"
    >
      <button
        type="button"
        @click="cancel"
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
      >
        Batal
      </button>
      <button
        type="button"
        @click="confirm"
        class="school-theme-primary-action rounded-md px-4 py-2 text-sm font-medium focus:outline-none"
      >
        Lanjutkan
      </button>
    </Confirmation>
  </BaseFormModal>

  <!-- Notification Modal -->
  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>

<style scoped>
.school-theme-primary-action {
  border-color: var(--school-secondary);
  background: var(--school-secondary);
  color: var(--school-on-secondary);
}

.school-theme-primary-action:hover:not(:disabled) {
  border-color: var(--school-secondary-hover);
  background: var(--school-secondary-hover);
}

.school-theme-accent-bg {
  background: var(--school-secondary);
}
</style>
