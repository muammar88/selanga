<script setup lang="ts">
import InputCurrency from '@/components/Form/InputCurrency.vue';
import SelectField from '@/components/Form/SelectField.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { biayaSppService } from '@/service/sekolah/biaya_sekolah';
import { computed, ref, watch } from 'vue';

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
const levelOptions = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  name: `Tingkat ${i + 1}`,
}));

const defaultForm = () => ({
  id: undefined,
  level: '',
  amount: 0,
});

const form = ref(defaultForm());

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.level || form.value.level === '0') {
    errors.value.level = 'Tingkat level kelas harus dipilih.';
    isValid = false;
  }

  if (form.value.amount < 0) {
    errors.value.amount = 'Nominal biaya tidak boleh negatif.';
    isValid = false;
  }

  return isValid;
};

const isSubmitting = ref(false);

const handleSubmit = async () => {
  if (!validateForm()) return;

  isSubmitting.value = true;
  try {
    if (props.mode === 'add') {
      await biayaSppService.create({
        level: Number(form.value.level),
        amount: Number(form.value.amount),
      });
      displayNotification('Tagihan SPP baru berhasil dibuat.', 'success');
    } else {
      await biayaSppService.update(form.value.id!, {
        amount: Number(form.value.amount),
      });
      displayNotification('Tagihan SPP berhasil diperbarui.', 'success');
    }

    // Sukses, close modal setelah sedikit delay agar notif terbaca
    setTimeout(() => {
      emit('close');
      resetForm();
    }, 1000);
  } catch (error: any) {
    console.error('Submit error:', error);
    const msg = error.response?.data?.message || 'Terjadi kesalahan saat menyimpan data.';
    displayNotification(typeof msg === 'string' ? msg : msg[0], 'error');
  } finally {
    isSubmitting.value = false;
  }
};

watch(
  () => props.show,
  (isShow) => {
    if (isShow) {
      if (props.mode === 'edit' && props.initialData) {
        form.value = {
          id: props.initialData.id,
          level: String(props.initialData.level),
          amount: props.initialData.amount,
        };
      } else {
        resetForm();
      }
    }
  },
);

const modalTitle = computed(() => (props.mode === 'add' ? 'Tambah Biaya SPP' : 'Edit Biaya SPP'));
const submitLabel = computed(() => (props.mode === 'add' ? 'Simpan SPP' : 'Update SPP'));
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="modalTitle"
    :size="`max-w-md`"
    :loading="loading || isSubmitting"
    :submit-label="submitLabel"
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
    <div class="space-y-5">
      <div class="grid grid-cols-1 gap-5">
        <!-- Level Kelas -->
        <SelectField
          v-model="form.level"
          id="level"
          label="Tingkat Level Kelas"
          placeholder="Pilih Tingkat"
          :options="levelOptions"
          :error="errors?.level"
          :disabled="mode === 'edit'"
          required
        />

        <!-- Nominal Biaya -->
        <InputCurrency
          v-model="form.amount"
          id="amount"
          label="Nominal Tagihan"
          placeholder="Rp 0"
          :error="errors?.amount"
          required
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
