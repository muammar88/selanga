<script setup lang="ts">
import {
  subscriptionPaymentsService,
  type SubscriptionPayment,
} from '@/service/administrator/subscriptionPayments';
import { ref, watch } from 'vue';

const props = defineProps<{
  open: boolean;
  payment: SubscriptionPayment | null;
}>();
const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'changed'): void;
}>();

const detail = ref<SubscriptionPayment | null>(null);
const preview = ref<any>(null);
const isLoading = ref(false);
const isActionBusy = ref(false);
const error = ref('');
const notice = ref('');
const cancelReason = ref('');
const showCancel = ref(false);
const proofFile = ref<File | null>(null);

watch(
  () => [props.open, props.payment?.id] as const,
  async ([open, id]) => {
    if (!open || !id) return;
    detail.value = props.payment;
    preview.value = null;
    error.value = '';
    notice.value = '';
    cancelReason.value = '';
    showCancel.value = false;
    proofFile.value = null;
    await loadDetail();
  },
  { immediate: true },
);

const loadDetail = async () => {
  if (!props.payment) return;
  isLoading.value = true;
  error.value = '';
  try {
    detail.value = await subscriptionPaymentsService.detail(props.payment.id);
    if (detail.value.status === 'PENDING_CONFIRMATION') {
      preview.value = await subscriptionPaymentsService.preview(props.payment.id);
    }
  } catch (loadError) {
    error.value = messageOf(loadError, 'Detail pembayaran gagal dimuat.');
  } finally {
    isLoading.value = false;
  }
};

const confirmPayment = async () => {
  if (!detail.value || !preview.value || isActionBusy.value) return;
  isActionBusy.value = true;
  error.value = '';
  try {
    detail.value = await subscriptionPaymentsService.confirm(
      detail.value.id,
      preview.value.revision,
      preview.value.feeRevision,
    );
    preview.value = null;
    emit('changed');
  } catch (confirmError) {
    error.value = messageOf(
      confirmError,
      'Konfirmasi gagal. Muat ulang preview sebelum mencoba lagi.',
    );
    if (
      (confirmError as any)?.response?.data?.reason_code ===
      'SUBSCRIPTION_PREVIEW_STALE'
    ) {
      await loadDetail();
    }
  } finally {
    isActionBusy.value = false;
  }
};

const cancelPayment = async () => {
  if (!detail.value || !cancelReason.value.trim() || isActionBusy.value) return;
  isActionBusy.value = true;
  error.value = '';
  try {
    detail.value = await subscriptionPaymentsService.cancel(
      detail.value.id,
      cancelReason.value.trim(),
    );
    showCancel.value = false;
    emit('changed');
  } catch (cancelError) {
    error.value = messageOf(cancelError, 'Pembayaran gagal dibatalkan.');
  } finally {
    isActionBusy.value = false;
  }
};

const uploadProof = async () => {
  if (!detail.value || !proofFile.value || isActionBusy.value) return;
  isActionBusy.value = true;
  error.value = '';
  try {
    await subscriptionPaymentsService.uploadProof(detail.value.id, proofFile.value);
    proofFile.value = null;
    notice.value = 'Bukti pembayaran berhasil disimpan.';
    await loadDetail();
    emit('changed');
  } catch (uploadError) {
    error.value = messageOf(uploadError, 'Bukti gagal diunggah.');
  } finally {
    isActionBusy.value = false;
  }
};

const openProof = async () => {
  if (!detail.value) return;
  try {
    const url = await subscriptionPaymentsService.proofUrl(detail.value.id);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (proofError) {
    error.value = messageOf(proofError, 'Bukti tidak dapat dibuka.');
  }
};

function money(value: string | null | undefined) {
  if (!value) return '—';
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(BigInt(value));
  } catch {
    return value;
  }
}
function dateTime(value: string | null | undefined) {
  return value
    ? new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value))
    : '—';
}
function messageOf(errorValue: unknown, fallback: string) {
  const candidate = errorValue as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = candidate.response?.data?.message;
  return Array.isArray(message) ? message.join(' ') : message || fallback;
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[90] flex items-center justify-center bg-gray-950/60 p-3 sm:p-6"
      @mousedown.self="!isActionBusy && emit('close')"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-detail-title"
        class="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-gray-900 sm:p-6"
      >
        <header class="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="payment-detail-title" class="text-xl font-black text-seulanga-navy dark:text-white">
              Detail Pembayaran
            </h2>
            <p class="mt-1 font-mono text-xs text-gray-500">
              {{ detail?.transactionNumber }}
            </p>
          </div>
          <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Tutup detail pembayaran"
            @click="emit('close')"
          >
            <font-awesome-icon :icon="['fas', 'xmark']" />
          </button>
        </header>

        <p v-if="error" role="alert" class="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {{ error }}
        </p>
        <p v-if="notice" class="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {{ notice }}
        </p>
        <p v-if="isLoading" class="py-8 text-center text-sm text-gray-500">
          Memuat detail...
        </p>

        <div v-else-if="detail" class="space-y-5">
          <dl class="grid gap-3 rounded-2xl bg-gray-50 p-4 text-sm dark:bg-gray-800 sm:grid-cols-2">
            <div><dt class="detail-label">Sekolah</dt><dd>{{ detail.schoolName || detail.school?.name || '—' }}</dd></div>
            <div><dt class="detail-label">Status</dt><dd><span class="status-pill">{{ detail.status }}</span></dd></div>
            <div><dt class="detail-label">Nominal</dt><dd class="font-bold">{{ money(detail.amount) }}</dd></div>
            <div><dt class="detail-label">Durasi</dt><dd>{{ detail.durationMonths }} bulan</dd></div>
            <div><dt class="detail-label">Dibayar pada</dt><dd>{{ dateTime(detail.paidAt) }}</dd></div>
            <div><dt class="detail-label">Metode</dt><dd>{{ detail.method === 'CASH' ? 'Tunai' : 'Transfer bank' }}</dd></div>
            <div><dt class="detail-label">Referensi</dt><dd>{{ detail.reference || '—' }}</dd></div>
            <div><dt class="detail-label">Dicatat oleh</dt><dd>{{ detail.recordedByName }}</dd></div>
            <div class="sm:col-span-2"><dt class="detail-label">Catatan</dt><dd>{{ detail.note || '—' }}</dd></div>
          </dl>

          <section v-if="preview" class="rounded-2xl border border-blue-200 p-4 dark:border-blue-900">
            <h3 class="mb-3 font-bold text-gray-900 dark:text-white">Review Perpanjangan</h3>
            <p class="text-sm text-gray-600 dark:text-gray-300">
              Periode berakhir: <strong>{{ dateTime(preview.previousEndAt) }}</strong>
              → <strong>{{ dateTime(preview.resultingEndAt) }}</strong>
            </p>
            <p class="mt-2 text-xs text-gray-500">
              Zona waktu Asia/Jakarta. Konfirmasi akan memperpanjang tepat sekali dalam transaksi database.
            </p>
            <p class="mt-2 text-xs font-bold">
              Tujuan lifecycle: {{ preview.purpose || 'UNCLASSIFIED' }} · Fee broker: {{ money(preview.totalFee) }}
            </p>
            <ul class="mt-2 space-y-1 text-xs">
              <li v-for="broker in preview.brokers ?? []" :key="broker.schoolBrokerId">
                {{ broker.brokerName }} — {{ money(broker.feeAmount) }}
              </li>
            </ul>
          </section>

          <section v-if="detail.status === 'PENDING_CONFIRMATION'" class="rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
            <h3 class="mb-2 font-bold text-gray-900 dark:text-white">Bukti pembayaran</h3>
            <div v-if="detail.proofAvailable" class="mb-3">
              <button type="button" class="secondary" @click="openProof">Buka Bukti Privat</button>
            </div>
            <div class="flex flex-col gap-2 sm:flex-row">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                class="min-w-0 flex-1 text-sm"
                @change="proofFile = ($event.target as HTMLInputElement).files?.[0] ?? null"
              />
              <button type="button" class="secondary" :disabled="!proofFile || isActionBusy" @click="uploadProof">
                Unggah / Ganti Bukti
              </button>
            </div>
          </section>

          <section v-if="detail.status === 'CONFIRMED'" class="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
            Dikonfirmasi oleh {{ detail.confirmedByName }} pada {{ dateTime(detail.confirmedAt) }}.
            Pembayaran confirmed bersifat read-only.
          </section>
          <section v-if="detail.brokerFees?.length" class="rounded-2xl border border-gray-200 p-4">
            <h3 class="mb-2 font-bold">Hak fee broker</h3>
            <div v-for="fee in detail.brokerFees" :key="fee.id" class="border-t border-gray-100 py-2 text-sm first:border-0">
              <strong>{{ fee.brokerName }}</strong>
              <span class="block text-xs">Hak {{ money(fee.feeAmount) }} · Dibayar {{ money(fee.paid) }} · Sisa {{ money(fee.outstanding) }}</span>
            </div>
          </section>
          <section v-if="detail.status === 'CANCELLED'" class="rounded-2xl bg-rose-50 p-4 text-sm text-rose-800">
            Dibatalkan pada {{ dateTime(detail.cancelledAt) }}. Alasan: {{ detail.cancelReason || '—' }}
          </section>

          <footer v-if="detail.status === 'PENDING_CONFIRMATION'" class="flex flex-wrap justify-end gap-3">
            <button type="button" class="danger" @click="showCancel = true">Batalkan</button>
            <button type="button" class="primary" :disabled="!preview || isActionBusy" @click="confirmPayment">
              {{ isActionBusy ? 'Memproses...' : 'Konfirmasi Penerimaan' }}
            </button>
          </footer>

          <form v-if="showCancel" class="rounded-2xl border border-rose-200 p-4" @submit.prevent="cancelPayment">
            <label class="detail-label" for="cancel-payment-reason">Alasan pembatalan</label>
            <textarea
              id="cancel-payment-reason"
              v-model="cancelReason"
              required
              maxlength="1000"
              rows="3"
              class="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            />
            <div class="mt-3 flex justify-end gap-2">
              <button type="button" class="secondary" @click="showCancel = false">Kembali</button>
              <button type="submit" class="danger" :disabled="!cancelReason.trim() || isActionBusy">
                Simpan Pembatalan
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.detail-label {
  @apply mb-1 block text-[11px] font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400;
}
.status-pill {
  @apply rounded-full bg-gray-100 px-2 py-1 text-xs font-bold text-gray-700 dark:bg-gray-700 dark:text-gray-200;
}
.primary { @apply min-h-11 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50; }
.secondary { @apply min-h-11 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200; }
.danger { @apply min-h-11 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50; }
</style>
