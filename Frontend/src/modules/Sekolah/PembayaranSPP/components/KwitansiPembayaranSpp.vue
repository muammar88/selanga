<script setup lang="ts">
import type { SppReceiptData } from '@/service/sekolah/pembayaran_spp';
import { computed } from 'vue';
import { formatPaymentMethod, formatRupiah, formatSppPeriod, sortSppMonths } from '../kwitansiSpp';

const props = defineProps<{
  data: SppReceiptData;
}>();

const months = computed(() => sortSppMonths(props.data.months));
const schoolAddress = computed(() => {
  const school = props.data.sekolah;
  return [school?.alamat, school?.kabupaten_kota].filter(Boolean).join(', ');
});
</script>

<template>
  <article class="kwitansi-sheet mx-auto w-full max-w-[210mm] bg-white p-6 text-slate-900 sm:p-9">
    <header class="border-b-2 border-slate-800 pb-5 text-center">
      <p class="text-[10px] font-bold uppercase tracking-[0.28em] text-slate-500">
        Bukti Pembayaran Resmi
      </p>
      <h2 class="mt-2 text-2xl font-black tracking-tight">KWITANSI PEMBAYARAN SPP</h2>
      <p class="mt-2 text-base font-bold">{{ data.sekolah?.name || 'Sekolah' }}</p>
      <p v-if="schoolAddress" class="mt-1 text-xs text-slate-500">{{ schoolAddress }}</p>
    </header>

    <section class="grid grid-cols-1 gap-4 border-b border-slate-200 py-5 sm:grid-cols-2">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">No. Transaksi</p>
        <p class="mt-1 text-sm font-bold">{{ data.invoice_number }}</p>
      </div>
      <div class="sm:text-right">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tanggal / Waktu</p>
        <p class="mt-1 text-sm font-semibold">{{ data.paid_at }}</p>
      </div>
      <div>
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Pembayaran atas nama siswa
        </p>
        <p class="mt-1 text-sm font-bold">{{ data.siswa?.name || '-' }}</p>
        <p class="mt-0.5 text-xs text-slate-500">
          NIS: {{ data.siswa?.nis || '-' }}
          <span v-if="data.siswa?.kelas?.name"> · Kelas: {{ data.siswa.kelas.name }}</span>
        </p>
      </div>
      <div class="sm:text-right">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Metode</p>
        <p class="mt-1 text-sm font-semibold">{{ formatPaymentMethod(data.payment_method) }}</p>
      </div>
    </section>

    <section class="py-5">
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr class="border-y border-slate-300 bg-slate-50">
            <th class="px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider">
              Periode
            </th>
            <th class="px-3 py-2 text-right text-[10px] font-bold uppercase tracking-wider">
              Nominal
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(month, index) in months"
            :key="`${month.billing_year}-${month.billing_month}-${index}`"
            class="border-b border-slate-100"
          >
            <td class="px-3 py-2.5 font-semibold">
              SPP {{ formatSppPeriod(month.billing_month, month.billing_year) }}
            </td>
            <td class="px-3 py-2.5 text-right font-semibold">
              {{ formatRupiah(month.amount_billed) }}
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="border-t-2 border-slate-800">
            <th class="px-3 py-3 text-left font-black">TOTAL PEMBAYARAN</th>
            <th class="px-3 py-3 text-right text-lg font-black">
              {{ formatRupiah(data.total_billed) }}
            </th>
          </tr>
        </tfoot>
      </table>
    </section>

    <section
      class="flex flex-col gap-3 border-t border-slate-200 pt-4 text-xs sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        <p>
          Diterima oleh:
          <span class="font-bold">{{ data.received_by?.name || '-' }}</span>
        </p>
        <p v-if="data.note" class="mt-2 max-w-md whitespace-pre-wrap text-slate-600">
          Catatan: {{ data.note }}
        </p>
      </div>
      <p class="text-slate-500">Dokumen ini dihasilkan dari transaksi tersimpan.</p>
    </section>
  </article>
</template>
