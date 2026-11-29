<script setup lang="ts">
import BaseModal from '@/components/Modal/Form.vue';
import type { Broker } from '@/service/administrator/brokers';
import { ref, watch } from 'vue';

const props = defineProps<{
  show: boolean;
  broker: Broker | null;
  loading: boolean;
  serverError: string;
}>();
const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'submit', payload: {
    name: string;
    phone?: string;
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
    note?: string;
  }): void;
}>();
const form = ref({
  name: '',
  phone: '',
  bankName: '',
  accountNumber: '',
  accountHolder: '',
  note: '',
});
const validationError = ref('');
watch(
  () => [props.show, props.broker?.id],
  ([show]) => {
    if (!show) return;
    form.value = {
      name: props.broker?.name ?? '',
      phone: props.broker?.phone ?? '',
      bankName: props.broker?.bankName ?? '',
      accountNumber: props.broker?.accountNumber ?? '',
      accountHolder: props.broker?.accountHolder ?? '',
      note: props.broker?.note ?? '',
    };
    validationError.value = '';
  },
  { immediate: true },
);
const submit = () => {
  validationError.value = '';
  if (!form.value.name.trim()) {
    validationError.value = 'Nama broker wajib diisi.';
    return;
  }
  emit('submit', {
    name: form.value.name.trim(),
    phone: form.value.phone.trim() || undefined,
    bankName: form.value.bankName.trim() || undefined,
    accountNumber: form.value.accountNumber.trim() || undefined,
    accountHolder: form.value.accountHolder.trim() || undefined,
    note: form.value.note.trim() || undefined,
  });
};
</script>

<template>
  <BaseModal
    :show="show"
    :title="broker ? 'Edit Broker' : 'Tambah Broker'"
    :loading="loading"
    :submit-label="broker ? 'Simpan Perubahan' : 'Tambah Broker'"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="submit"
  >
    <p v-if="validationError || serverError" role="alert" class="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
      {{ validationError || serverError }}
    </p>
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="field sm:col-span-2">Nama broker<input v-model="form.name" maxlength="120" required /></label>
      <label class="field">Telepon<input v-model="form.phone" maxlength="40" /></label>
      <label class="field">Bank<input v-model="form.bankName" maxlength="100" /></label>
      <label class="field">Nomor rekening<input v-model="form.accountNumber" maxlength="80" inputmode="numeric" /></label>
      <label class="field">Pemilik rekening<input v-model="form.accountHolder" maxlength="120" /></label>
      <label class="field sm:col-span-2">Catatan<textarea v-model="form.note" maxlength="1000" rows="3" /></label>
    </div>
  </BaseModal>
</template>

<style scoped>
.field { @apply grid gap-1 text-sm font-bold text-gray-700; }
.field input, .field textarea { @apply min-h-11 rounded-xl border border-gray-300 px-3 py-2 font-normal; }
</style>
