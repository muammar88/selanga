<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import SchoolForm from '@/components/Modal/SchoolForm.vue';
import {
  attendanceStatuses,
  employeeAttendanceReportService,
  validateReportDates,
  type EmployeeReportType,
} from '../employeeAttendanceReport';
import { createEmployeeAttendancePdf } from '../employeeAttendancePdf';

const props = defineProps<{ jenis: EmployeeReportType }>();
const emit = defineEmits<{ close: [] }>();
const options = ref<Awaited<ReturnType<typeof employeeAttendanceReportService.options>> | null>(
  null,
);
const loading = ref(true);
const printing = ref(false);
const error = ref('');
const dateStart = ref('');
const dateEnd = ref('');
const employee = ref<number | undefined>();
const status = ref('semua');
let version = 0;

function errorMessage(err: unknown, fallback: string) {
  const message = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && typeof message[0] === 'string') return message[0];
  return fallback;
}

async function loadOptions() {
  const request = ++version;
  loading.value = true;
  error.value = '';
  try {
    const result = await employeeAttendanceReportService.options();
    if (request !== version) return;
    options.value = result;
    dateEnd.value = result.school.today;
    dateStart.value = `${result.school.today.slice(0, 7)}-01`;
  } catch (err) {
    if (request === version)
      error.value = errorMessage(err, 'Pilihan pegawai belum dapat dimuat. Silakan coba lagi.');
  } finally {
    if (request === version) loading.value = false;
  }
}

async function printReport() {
  if (printing.value || loading.value || !options.value) return;
  error.value = validateReportDates(dateStart.value, dateEnd.value, options.value.school.today);
  if (error.value) return;
  const request = ++version;
  printing.value = true;
  try {
    const report = await employeeAttendanceReportService.get({
      jenis: props.jenis,
      tanggal_mulai: dateStart.value,
      tanggal_selesai: dateEnd.value,
      pegawai_id: employee.value,
      status: props.jenis === 'riwayat' ? status.value : 'semua',
    });
    if (request !== version) return;
    if (props.jenis === 'rekap' ? report.employees.length === 0 : report.items.length === 0) {
      error.value = 'Tidak ada data absensi pegawai untuk filter ini. Ubah filter lalu coba lagi.';
      return;
    }
    const pdf = await createEmployeeAttendancePdf(report);
    if (request !== version) return;
    pdf.save(
      `${report.jenis}-absensi-pegawai-${report.periode.tanggal_mulai}-${report.periode.tanggal_selesai}.pdf`,
    );
    if (request === version) emit('close');
  } catch (err) {
    if (request === version)
      error.value = errorMessage(err, 'PDF belum dapat dibuat. Silakan coba lagi.');
  } finally {
    if (request === version) printing.value = false;
  }
}

onMounted(loadOptions);
onBeforeUnmount(() => {
  version++;
});
</script>

<template>
  <SchoolForm
    :show="true"
    :title="jenis === 'rekap' ? 'Cetak Rekap Absensi Pegawai' : 'Cetak Riwayat Absensi Pegawai'"
    submit-label="Unduh PDF"
    :loading="printing"
    :hide-footer="!options"
    @submit="printReport"
    @close="emit('close')"
    @cancel="emit('close')"
  >
    <p class="mb-4 text-sm text-gray-600">
      Pilih periode dan pegawai. PDF dibuat setelah Anda menekan Unduh PDF.
    </p>
    <p v-if="loading" role="status">Memuat pilihan pegawai...</p>
    <div v-if="error" role="alert" class="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
      {{ error }}
    </div>
    <div v-if="!loading && !options" class="flex gap-3">
      <button type="button" class="rounded-lg border px-4 py-2" @click="loadOptions">
        Coba Lagi
      </button>
      <button type="button" class="rounded-lg border px-4 py-2" @click="emit('close')">
        Batal
      </button>
    </div>
    <fieldset v-if="options" :disabled="printing" class="space-y-4">
      <p class="text-xs text-gray-500">
        Tanggal mengikuti zona waktu sekolah: {{ options.school.timezone }}.
      </p>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label class="block text-sm font-semibold"
          >Tanggal mulai
          <input
            v-model="dateStart"
            type="date"
            required
            :max="options.school.today"
            class="mt-1 block w-full rounded-lg border border-gray-300 p-2"
          />
        </label>
        <label class="block text-sm font-semibold"
          >Tanggal selesai
          <input
            v-model="dateEnd"
            type="date"
            required
            :max="options.school.today"
            class="mt-1 block w-full rounded-lg border border-gray-300 p-2"
          />
        </label>
      </div>
      <label class="block text-sm font-semibold"
        >Pegawai
        <select v-model="employee" class="mt-1 block w-full rounded-lg border border-gray-300 p-2">
          <option :value="undefined">Semua Pegawai</option>
          <option v-for="item in options.employees" :key="item.id" :value="item.id">
            {{ item.name || '-' }}{{ item.nip ? ` / ${item.nip}` : '' }}
          </option>
        </select>
      </label>
      <label v-if="jenis === 'riwayat'" class="block text-sm font-semibold"
        >Status kehadiran
        <select v-model="status" class="mt-1 block w-full rounded-lg border border-gray-300 p-2">
          <option v-for="[key, label] in attendanceStatuses" :key="key" :value="key">
            {{ label }}
          </option>
        </select>
      </label>
    </fieldset>
  </SchoolForm>
</template>
