<script setup lang="ts">
import { ref, watch } from 'vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import PrimaryButtonLight from '@/components/Button/PrimaryButtonLight.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import LightButton from '@/components/Button/LightButton.vue';
import IconPlus from '@/components/Icons/IconPlus.vue';
import EditIcon from '@/components/Icons/EditIcon.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';
import { useNotification } from '@/composables/useNotification';
import { useConfirmation } from '@/composables/useConfirmation';
import Notification from '@/components/Modal/Notification.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import { ppdbFaqService } from '@/service/sekolah/ppdbFaq';

const { displayNotification, showNotification, notificationType, notificationMessage, hideNotification } = useNotification();
const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm: submitConfirm, cancel: cancelConfirm } = useConfirmation();

const props = defineProps<{
  show: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const uuid = localStorage.getItem('uuid') || '';
const faqs = ref<any[]>([]);
const isLoading = ref(false);
const isSubmitting = ref(false);

const isEditing = ref(false);
const editingId = ref<number | null>(null);

const form = ref({
  question: '',
  answer: '',
  is_open: false,
});

const errors = ref<Record<string, string>>({});

const resetForm = () => {
  form.value = { question: '', answer: '', is_open: false };
  isEditing.value = false;
  editingId.value = null;
  errors.value = {};
};

const fetchFaqs = async () => {
  isLoading.value = true;
  try {
    console.log("Fetch FAQ called");
    const res = await ppdbFaqService.getAll(uuid);
    console.log("Fetch FAQ success:", res);
    faqs.value = res.data.data;
  } catch (error) {
    console.error("Fetch FAQ error:", error);
    displayNotification('Gagal mengambil data FAQ', 'error');
  } finally {
    isLoading.value = false;
  }
};

watch(() => props.show, (show) => {
  console.log("Modal show state changed:", show);
  if (show) {
    resetForm();
    fetchFaqs();
  }
}, { immediate: true });

const validate = () => {
  let valid = true;
  errors.value = {};
  if (!form.value.question.trim()) {
    errors.value.question = 'Pertanyaan tidak boleh kosong';
    valid = false;
  }
  if (!form.value.answer.trim()) {
    errors.value.answer = 'Jawaban tidak boleh kosong';
    valid = false;
  }
  return valid;
};

const submitForm = async () => {
  if (!validate()) return;
  
  isSubmitting.value = true;
  try {
    if (isEditing.value && editingId.value) {
      await ppdbFaqService.update(uuid, editingId.value, form.value);
      displayNotification('FAQ berhasil diperbarui', 'success');
    } else {
      await ppdbFaqService.create(uuid, form.value);
      displayNotification('FAQ berhasil ditambahkan', 'success');
    }
    resetForm();
    await fetchFaqs();
  } catch (error) {
    displayNotification('Gagal menyimpan FAQ', 'error');
  } finally {
    isSubmitting.value = false;
  }
};

const editFaq = (faq: any) => {
  isEditing.value = true;
  editingId.value = faq.id;
  form.value = {
    question: faq.question,
    answer: faq.answer,
    is_open: faq.is_open,
  };
};

const deleteFaq = async (id: number) => {
  displayConfirmation(
    'Konfirmasi Hapus FAQ',
    'Apakah Anda yakin ingin menghapus FAQ ini? Tindakan ini tidak dapat dibatalkan.',
    async () => {
      try {
        await ppdbFaqService.delete(uuid, id);
        displayNotification('FAQ berhasil dihapus', 'success');
        if (editingId.value === id) resetForm();
        await fetchFaqs();
      } catch (error) {
        displayNotification('Gagal menghapus FAQ', 'error');
      }
    }
  );
};
</script>

<template>
  <BaseFormModal
    :show="show"
    title="Kelola FAQ PPDB"
    size="max-w-3xl"
    :loading="false"
    :hideFooter="true"
    @close="emit('close')"
  >
    <div class="flex flex-col gap-6 pb-6">
      <!-- Top side: Form -->
      <div class="bg-gray-50 p-5 rounded-xl border border-gray-100">
        <h3 class="font-bold text-sm text-gray-800 mb-4">{{ isEditing ? 'Edit FAQ' : 'Tambah FAQ Baru' }}</h3>
        <div class="space-y-4">
          <InputText
            v-model="form.question"
            id="faq-question"
            label="Pertanyaan"
            placeholder="Contoh: Kapan pendaftaran ditutup?"
            :errorMessage="errors.question"
          />
          <TextArea
            v-model="form.answer"
            id="faq-answer"
            label="Jawaban"
            placeholder="Masukkan jawaban dari pertanyaan tersebut..."
            :rows="4"
            :errorMessage="errors.answer"
          />
          <div class="flex items-center gap-2">
            <input type="checkbox" id="faq-open" v-model="form.is_open" class="rounded text-blue-600 focus:ring-blue-500" />
            <label for="faq-open" class="text-sm text-gray-700">Tampilkan secara default (Terbuka)</label>
          </div>
          
          <div class="flex gap-2 pt-2">
            <PrimaryButtonLight @click="submitForm" :disabled="isSubmitting" class="w-full justify-center">
              {{ isSubmitting ? 'Menyimpan...' : (isEditing ? 'Perbarui FAQ' : 'Simpan FAQ') }}
            </PrimaryButtonLight>
            <DangerButton v-if="isEditing" @click.prevent="resetForm" type="button" class="shrink-0">
              <DeleteIcon/>
            </DangerButton>
          </div>
        </div>
      </div>

      <!-- Bottom side: List -->
      <div class="border border-gray-100 rounded-xl overflow-hidden flex flex-col h-[400px]">
        <div class="bg-gray-100 px-4 py-3 border-b border-gray-200">
          <h3 class="font-bold text-sm text-gray-800">Daftar FAQ ({{ faqs.length }})</h3>
        </div>
        
        <div class="flex-1 overflow-y-auto p-4">
          <div v-if="isLoading" class="flex justify-center py-8">
            <LoadingSpinner label="Memuat FAQ..." />
          </div>
          <div v-else-if="faqs.length === 0" class="text-center py-10 text-gray-400 text-sm italic">
            Belum ada FAQ yang ditambahkan.
          </div>
          <div v-else class="space-y-3">
            <div v-for="faq in faqs" :key="faq.id" class="border border-gray-200 rounded-lg p-3 bg-white hover:border-blue-300 transition-colors">
              <div class="flex justify-between items-start gap-3">
                <div class="flex-1">
                  <div class="font-semibold text-sm text-gray-800 flex items-center gap-2">
                    Q: {{ faq.question }}
                    <span v-if="faq.is_open" class="bg-green-100 text-green-700 text-[10px] px-1.5 py-0.5 rounded font-bold">Terbuka</span>
                  </div>
                  <div class="text-xs text-gray-600 mt-1 line-clamp-2">A: {{ faq.answer }}</div>
                </div>
                <div class="flex gap-1 shrink-0">
                  <LightButton @click="editFaq(faq)" title="Edit">
                    <EditIcon class="w-4 h-4" />
                  </LightButton>
                  <DangerButton @click="deleteFaq(faq.id)" title="Hapus">
                    <DeleteIcon class="w-4 h-4 " />
                  </DangerButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Local Notification for Modal -->
    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      @close="hideNotification"
    />

    <!-- Confirmation Modal -->
    <Confirmation
      :show-confirm-dialog="showConfirmDialog"
      :confirm-title="confirmTitle"
      :confirm-message="confirmMessage"
    >
      <button
        @click="cancelConfirm"
        class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
      >
        Batal
      </button>
      <button
        @click="submitConfirm"
        class="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 focus:outline-none shadow-[0_0_15px_rgba(225,29,72,0.5)] transition-all"
      >
        Hapus
      </button>
    </Confirmation>
  </BaseFormModal>
</template>
