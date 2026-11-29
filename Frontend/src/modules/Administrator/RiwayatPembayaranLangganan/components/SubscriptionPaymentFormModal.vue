<script setup lang="ts">
import type { SchoolOption } from '@/service/administrator/subscriptionPayments';
import {
  subscriptionPaymentsService,
  type SubscriptionPayment,
} from '@/service/administrator/subscriptionPayments';
import { computed, ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  schools: SchoolOption[];
  initialSchoolId?: number | null;
}>();
const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'saved', payment: SubscriptionPayment, warning?: string): void;
}>();

const amount = ref('');
const durationMonths = ref(12);
const sekolahId = ref<number | ''>('');
const paidAt = ref(localDateTime(new Date()));
const method = ref<'BANK_TRANSFER' | 'CASH'>('BANK_TRANSFER');
const reference = ref('');
const note = ref('');
const proof = ref<File | null>(null);
const isSubmitting = ref(false);
const error = ref('');
const requestKey = ref(newRequestKey());
const fileInput = ref<HTMLInputElement | null>(null);
const canSubmit = computed(
  () =>
    /^\d{1,18}$/.test(amount.value) &&
    Number(amount.value) > 0 &&
    Number(durationMonths.value) === 12 &&
    Number(sekolahId.value) > 0 &&
    Boolean(paidAt.value),
);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    requestKey.value = newRequestKey();
    sekolahId.value = props.initialSchoolId ?? '';
    amount.value = '';
    durationMonths.value = 12;
    paidAt.value = localDateTime(new Date());
    method.value = 'BANK_TRANSFER';
    reference.value = '';
    note.value = '';
    proof.value = null;
    error.value = '';
    if (fileInput.value) fileInput.value.value = '';
  },
);

const submit = async () => {
  if (!canSubmit.value || isSubmitting.value) {
    error.value = 'Lengkapi sekolah, nominal rupiah bulat, dan durasi 1–120 bulan.';
    return;
  }
  isSubmitting.value = true;
  error.value = '';
  try {
    const payment = await subscriptionPaymentsService.create({
      sekolahId: Number(sekolahId.value),
      amount: amount.value,
      durationMonths: Number(durationMonths.value),
      paidAt: new Date(paidAt.value).toISOString(),
      method: method.value,
      reference: reference.value.trim() || undefined,
      note: note.value.trim() || undefined,
      requestKey: requestKey.value,
    });
    let warning: string | undefined;
    if (proof.value) {
      try {
        await subscriptionPaymentsService.uploadProof(payment.id, proof.value);
      } catch {
        warning =
          'Pembayaran tersimpan sebagai pending, tetapi bukti gagal diunggah. Buka detail untuk mengunggah ulang.';
      }
    }
    emit('saved', payment, warning);
  } catch (submitError) {
    const candidate = submitError as {
      response?: { data?: { message?: string | string[] } };
    };
    const message = candidate.response?.data?.message;
    error.value = Array.isArray(message)
      ? message.join(' ')
      : message || 'Pembayaran gagal dicatat.';
  } finally {
    isSubmitting.value = false;
  }
};

function newRequestKey() {
  return globalThis.crypto?.randomUUID?.() ?? `payment-${Date.now()}-${Math.random()}`;
}

function localDateTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[90] flex items-center justify-center bg-gray-950/60 p-3 sm:p-6"
      @mousedown.self="!isSubmitting && emit('close')"
    >
      <form
        class="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-gray-900 sm:p-6"
        @submit.prevent="submit"
      >
        <header class="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 class="text-xl font-black text-seulanga-navy dark:text-white">
              Catat Pembayaran Langganan
            </h2>
            <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Catatan akan berstatus pending sampai penerimaan dikonfirmasi.
            </p>
          </div>
          <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Tutup form pembayaran"
            @click="emit('close')"
          >
            <font-awesome-icon :icon="['fas', 'xmark']" />
          </button>
        </header>

        <p
          v-if="error"
          role="alert"
          class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {{ error }}
        </p>

        <div class="grid gap-4 sm:grid-cols-2">
          <label class="field sm:col-span-2">
            <span>Sekolah</span>
            <select v-model.number="sekolahId" required>
              <option value="" disabled>Pilih sekolah</option>
              <option v-for="school in schools" :key="school.id" :value="school.id">
                {{ school.name || `Sekolah #${school.id}` }}
                {{ school.kabupaten_kota ? ` · ${school.kabupaten_kota}` : '' }}
              </option>
            </select>
          </label>
          <label class="field">
            <span>Nominal (IDR)</span>
            <input
              v-model="amount"
              inputmode="numeric"
              pattern="[0-9]{1,18}"
              placeholder="Contoh: 1500000"
              required
            />
          </label>
          <label class="field">
            <span>Durasi</span>
            <input v-model.number="durationMonths" type="number" readonly />
            <small>Transaksi baru selalu 1 tahun (12 bulan).</small>
          </label>
          <label class="field">
            <span>Tanggal pembayaran</span>
            <input v-model="paidAt" type="datetime-local" required />
          </label>
          <label class="field">
            <span>Metode</span>
            <select v-model="method">
              <option value="BANK_TRANSFER">Transfer bank</option>
              <option value="CASH">Tunai</option>
            </select>
          </label>
          <label class="field sm:col-span-2">
            <span>Referensi transfer</span>
            <input v-model="reference" maxlength="120" placeholder="Opsional" />
          </label>
          <label class="field sm:col-span-2">
            <span>Catatan</span>
            <textarea v-model="note" maxlength="1000" rows="3" placeholder="Opsional" />
          </label>
          <label class="field sm:col-span-2">
            <span>Bukti pembayaran</span>
            <input
              ref="fileInput"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              @change="proof = ($event.target as HTMLInputElement).files?.[0] ?? null"
            />
            <small>JPEG, PNG, WebP, atau PDF. Maksimal 5 MB.</small>
          </label>
        </div>

        <footer class="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" class="secondary" :disabled="isSubmitting" @click="emit('close')">
            Batal
          </button>
          <button type="submit" class="primary" :disabled="isSubmitting || !canSubmit">
            {{ isSubmitting ? 'Menyimpan...' : 'Catat sebagai Pending' }}
          </button>
        </footer>
      </form>
    </div>
  </Teleport>
</template>

<style scoped>
.field {
  @apply grid gap-1 text-xs font-bold text-gray-700 dark:text-gray-200;
}
.field input,
.field select,
.field textarea {
  @apply min-h-11 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-seulanga-blue focus:ring-2 focus:ring-seulanga-blue/30 dark:border-gray-700 dark:bg-gray-800 dark:text-white;
}
.field small {
  @apply font-normal text-gray-500 dark:text-gray-400;
}
.primary {
  @apply min-h-11 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50;
}
.secondary {
  @apply min-h-11 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200;
}
</style>
