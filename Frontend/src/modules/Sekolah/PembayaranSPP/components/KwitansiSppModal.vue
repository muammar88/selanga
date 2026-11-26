<script setup lang="ts">
import Form from '@/components/Modal/SchoolForm.vue';
import type { SppReceiptData } from '@/service/sekolah/pembayaran_spp';
import { pembayaranSppService } from '@/service/sekolah/pembayaran_spp';
import { IconPrinter, IconRefresh, IconX } from '@tabler/icons-vue';
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import KwitansiPembayaranSpp from './KwitansiPembayaranSpp.vue';
import { createKwitansiPrintJob } from '../printKwitansiSpp';

const props = defineProps<{
  show: boolean;
  invoiceId: number | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const data = ref<SppReceiptData | null>(null);
const isLoading = ref(false);
const errorMessage = ref('');
const printError = ref('');
const isPrinting = ref(false);
const receiptRef = ref<HTMLElement | null>(null);
let requestVersion = 0;
let cleanupPrint: (() => void) | null = null;

const cleanupActivePrint = () => {
  cleanupPrint?.();
  cleanupPrint = null;
};

const loadReceipt = async () => {
  if (!props.invoiceId) return;
  const version = ++requestVersion;
  isLoading.value = true;
  errorMessage.value = '';
  printError.value = '';

  try {
    const response = await pembayaranSppService.getDetailTransaction(props.invoiceId);
    if (version !== requestVersion || !props.show) return;
    data.value = response.data;
    await nextTick();
  } catch (error: any) {
    if (version !== requestVersion) return;
    data.value = null;
    const message = error.response?.data?.message;
    errorMessage.value = Array.isArray(message)
      ? message[0]
      : message || 'Kwitansi gagal dimuat. Transaksi tetap tersimpan.';
  } finally {
    if (version === requestVersion) {
      isLoading.value = false;
    }
  }
};

const handlePrint = async () => {
  if (isPrinting.value) return;
  isPrinting.value = true;
  printError.value = '';
  try {
    if (!receiptRef.value) throw new Error('Preview kwitansi belum siap.');
    cleanupActivePrint();
    const printJob = createKwitansiPrintJob(
      receiptRef.value,
      `Kwitansi ${data.value?.invoice_number || props.invoiceId}`,
    );
    cleanupPrint = printJob.cleanup;
    await printJob.print();
  } catch (error: any) {
    printError.value = error?.message || 'Dokumen cetak gagal dibuka.';
  } finally {
    isPrinting.value = false;
  }
};

watch(
  () => [props.show, props.invoiceId] as const,
  ([show, invoiceId]) => {
    requestVersion += 1;
    cleanupActivePrint();
    printError.value = '';
    if (show && invoiceId) {
      data.value = null;
      void loadReceipt();
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  requestVersion += 1;
  cleanupActivePrint();
});
</script>

<template>
  <Form
    :show="show"
    title="Preview Kwitansi SPP"
    size="max-w-4xl"
    hide-footer
    cancel-label="Tutup"
    @close="emit('close')"
    @cancel="emit('close')"
  >
    <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-16">
      <div
        class="h-9 w-9 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"
      ></div>
      <p class="text-sm text-slate-500">Menyiapkan kwitansi tersimpan...</p>
    </div>

    <div
      v-else-if="errorMessage"
      class="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900"
      role="alert"
    >
      <p class="font-bold">Pembayaran tidak perlu diulang.</p>
      <p class="mt-1 text-sm">{{ errorMessage }}</p>
      <button
        type="button"
        class="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-bold hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
        @click="loadReceipt"
      >
        <IconRefresh size="16" />
        Muat ulang kwitansi
      </button>
    </div>

    <div v-else-if="data" class="space-y-4">
      <div class="rounded-2xl border border-slate-200 bg-slate-100 p-2 sm:p-4">
        <div ref="receiptRef">
          <KwitansiPembayaranSpp :data="data" />
        </div>
      </div>

      <p v-if="printError" class="text-sm font-semibold text-rose-600" role="alert">
        {{ printError }} Gunakan tombol Cetak untuk mencoba lagi.
      </p>

      <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
          @click="emit('close')"
        >
          <IconX size="17" />
          Tutup
        </button>
        <button
          type="button"
          :disabled="isPrinting"
          class="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--school-secondary,#0f2155)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-700"
          @click="handlePrint"
        >
          <span
            v-if="isPrinting"
            class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          ></span>
          <IconPrinter v-else size="17" />
          {{ isPrinting ? 'Menyiapkan...' : 'Cetak' }}
        </button>
      </div>
    </div>
  </Form>
</template>
