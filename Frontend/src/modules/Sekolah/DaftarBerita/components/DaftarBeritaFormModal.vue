<script setup lang="ts">
import { ref, watch } from 'vue';
import { API_URL } from '@/config/config';
import { daftarBeritaService } from '@/service/sekolah/daftar_berita';
import BaseFormModal from '@/components/Modal/Form.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import InputCKEditor from '@/components/Form/InputCKEditor.vue';
import SelectField from '@/components/Form/SelectField.vue';
import InputFile from '@/components/Form/InputFile.vue';
import LightButton from '@/components/Button/LightButton.vue';
import Notification from '@/components/Modal/Notification.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import IconPlus from '@/components/Icons/IconPlus.vue';
import { useNotification } from '@/composables/useNotification';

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
const tagInput = ref('');
const isLoadingData = ref(false);

const defaultForm = () => ({
  title: '',
  content: '',
  excerpt: '',
  thumbnail: null as File | string | null,
  author: '',
  status: 'DRAFT',
  tags: [] as string[],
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
      if (props.mode === 'edit' && props.initialData) {
        form.value = {
          title: props.initialData.title || '',
          content: props.initialData.content || '',
          excerpt: props.initialData.excerpt || '',
          thumbnail: props.initialData.thumbnail || null, // existing filename
          author: props.initialData.author || '',
          status: props.initialData.status || 'DRAFT',
          tags: props.initialData.berita_tags?.map((bt: any) => bt.tag.name) || [],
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

      <div class="grid grid-cols-1 gap-5">
        <InputFile
          label="Thumbnail Berita"
          id="berita-thumbnail"
          accept=".jpg,.jpeg,.png"
          :maxSize="2048"
          :initialFileName="mode === 'edit' && typeof form.thumbnail === 'string' ? form.thumbnail : ''"
          :initialPreview="mode === 'edit' && props.initialData?.thumbnail_url ? `${API_URL}${props.initialData.thumbnail_url}` : ''"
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

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">Tags</label>
        <div class="flex gap-2">
          <input
            type="text"
            v-model="tagInput"
            @keydown.enter.prevent="addTag"
            placeholder="Tambah tag..."
            class="flex-1 rounded-md border-gray-300 shadow-sm focus:border-seulanga-primary focus:ring-seulanga-primary sm:text-sm p-2 border"
          />
          <LightButton type="button" @click="addTag"><IconPlus/></LightButton>
        </div>
        <div class="flex flex-wrap gap-2 mt-3">
          <span
            v-for="(tag, index) in form.tags"
            :key="index"
            class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-seulanga-primary/10 text-seulanga-primary border border-seulanga-primary/20"
          >
            {{ tag }}
            <button
              type="button"
              @click="removeTag(index)"
              class="ml-2 hover:text-red-500 transition-colors"
            >
              <font-awesome-icon icon="fa-solid fa-xmark" />
            </button>
          </span>
        </div>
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
