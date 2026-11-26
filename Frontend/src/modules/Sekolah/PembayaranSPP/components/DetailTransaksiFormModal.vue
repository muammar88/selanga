<script setup lang="ts">
import Form from '@/components/Modal/SchoolForm.vue';
import { useNotification } from '@/composables/useNotification';
import { pembayaranSppService, type SppReceiptData } from '@/service/sekolah/pembayaran_spp';
import { IconReceipt2 } from '@tabler/icons-vue';
import { onBeforeUnmount, ref, watch } from 'vue';
import { formatPaymentMethod, formatRupiah } from '../kwitansiSpp';

const props = defineProps<{
  show: boolean;
  id: number | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'open-receipt', id: number): void;
}>();

const { displayNotification } = useNotification();
const data = ref<SppReceiptData | null>(null);
const isLoading = ref(false);
let requestVersion = 0;

const fetchData = async () => {
  if (!props.id) return;
  const version = ++requestVersion;
  isLoading.value = true;
  data.value = null;

  try {
    const res = await pembayaranSppService.getDetailTransaction(props.id);
    if (version !== requestVersion || !props.show) return;
    data.value = res.data;
  } catch (error: any) {
    if (version !== requestVersion) return;
    console.error('Gagal memuat detail transaksi:', error);
    displayNotification('Gagal memuat detail transaksi', 'error');
  } finally {
    if (version === requestVersion) {
      isLoading.value = false;
    }
  }
};

watch(
  () => [props.show, props.id],
  ([newShow, newId]) => {
    if (newShow && newId) {
      fetchData();
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  requestVersion += 1;
});
</script>

<template>
  <Form
    :show="show"
    title="Detail Transaksi SPP"
    size="max-w-xl"
    cancelLabel="Tutup"
    @close="$emit('close')"
    @cancel="$emit('close')"
  >
    <!-- Skeleton/Loading state -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center py-12 space-y-3">
      <svg class="w-8 h-8 animate-spin text-indigo-500" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <span class="text-xs text-gray-500 font-medium animate-pulse"
        >Memuat detail transaksi...</span
      >
    </div>

    <div v-else-if="data" class="space-y-5 animate-fade-in">
      <!-- Transaksi & Waktu -->
      <div class="grid grid-cols-2 gap-4">
        <div class="flex flex-col bg-slate-50 p-3 rounded-xl border border-slate-100">
          <span class="text-[10px] uppercase font-bold tracking-wider text-slate-400"
            >No. Transaksi</span
          >
          <span class="text-sm font-bold text-slate-800 mt-0.5">{{
            data.invoice_number || '-'
          }}</span>
        </div>
        <div class="flex flex-col bg-slate-50 p-3 rounded-xl border border-slate-100">
          <span class="text-[10px] uppercase font-bold tracking-wider text-slate-400">Waktu</span>
          <span class="text-sm font-bold text-slate-800 mt-0.5">{{ data.paid_at }}</span>
        </div>
      </div>

      <!-- Informasi Siswa -->
      <div class="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/60 space-y-2">
        <span class="text-[10px] uppercase font-bold tracking-wider text-indigo-400"
          >Siswa / Pembayaran Atas Nama</span
        >
        <div class="flex flex-col">
          <span class="text-sm font-bold school-theme-accent">{{ data.siswa?.name || '-' }}</span>
          <span class="text-xs text-indigo-700/80 mt-0.5">NIS: {{ data.siswa?.nis || '-' }}</span>
          <span v-if="data.siswa?.kelas?.name" class="text-xs text-gray-500 mt-1">
            Kelas: <span class="font-semibold text-gray-700">{{ data.siswa.kelas.name }}</span>
          </span>
        </div>
      </div>

      <!-- Rincian Bulan -->
      <div class="flex flex-col">
        <span class="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2"
          >Bulan Yang Dibayar</span
        >
        <div class="grid grid-cols-1 gap-2">
          <div
            v-for="(m, idx) in data.months"
            :key="idx"
            class="flex items-center justify-between p-3 bg-indigo-50/40 text-indigo-900 text-xs font-semibold rounded-xl border border-indigo-100/60 shadow-sm"
          >
            <div class="flex flex-col">
              <span class="text-xs font-bold text-slate-800"
                >{{ m.billing_month }} {{ m.billing_year }}</span
              >
              <span class="text-[10px] text-indigo-600/80 mt-0.5">SPP Bulanan Siswa</span>
            </div>
            <span class="text-sm font-bold text-indigo-700">{{
              formatRupiah(m.amount_billed)
            }}</span>
          </div>
        </div>
      </div>

      <!-- Metode Pembayaran & Deskripsi -->
      <div class="grid grid-cols-2 gap-3">
        <div class="flex flex-col bg-slate-50 p-3 rounded-xl border border-slate-100">
          <span class="text-[10px] uppercase font-bold tracking-wider text-slate-400"
            >Metode Bayar</span
          >
          <span class="text-sm font-semibold text-slate-700 mt-0.5">{{
            formatPaymentMethod(data.payment_method)
          }}</span>
        </div>
        <div
          v-if="data.description"
          class="flex flex-col bg-slate-50 p-3 rounded-xl border border-slate-100"
        >
          <span class="text-[10px] uppercase font-bold tracking-wider text-slate-400"
            >Deskripsi Transaksi</span
          >
          <span class="text-sm text-slate-700 mt-0.5">{{ data.description }}</span>
        </div>
      </div>

      <!-- Detail Keuangan -->
      <div class="border-t border-gray-100 pt-4 space-y-2">
        <div class="flex items-center justify-between text-sm">
          <span class="text-gray-500">Total Tagihan</span>
          <span class="font-semibold text-gray-800">{{ formatRupiah(data.total_billed) }}</span>
        </div>
        <div class="flex items-center justify-between text-sm">
          <span class="text-gray-500">Uang Fisik</span>
          <span class="font-semibold text-indigo-700">{{ formatRupiah(data.amount_paid) }}</span>
        </div>
        <div
          v-if="data.change_amount > 0"
          class="flex items-center justify-between text-sm pt-2 border-t border-dashed border-slate-200"
        >
          <span class="text-gray-500">Kembalian</span>
          <span class="font-bold text-green-600">{{ formatRupiah(data.change_amount) }}</span>
        </div>
      </div>

      <!-- Diterima oleh -->
      <div
        class="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs mt-2"
      >
        <span class="text-slate-400 font-medium">Diterima oleh</span>
        <span class="font-bold text-slate-700">{{ data.received_by?.name || '-' }}</span>
      </div>

      <!-- Catatan -->
      <div
        v-if="data.note"
        class="flex flex-col bg-amber-50 p-3 rounded-xl border border-amber-100 text-xs"
      >
        <span class="text-[10px] uppercase font-bold tracking-wider text-amber-500 mb-1"
          >Catatan</span
        >
        <span class="text-sm text-amber-800 leading-relaxed">{{ data.note }}</span>
      </div>

      <button
        type="button"
        class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-800 transition hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        @click="emit('open-receipt', data.id)"
      >
        <IconReceipt2 size="18" />
        Lihat / Cetak Ulang Kwitansi
      </button>
    </div>
  </Form>
</template>
