<script setup lang="ts">
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { jadwalMataPelajaranService } from '@/service/sekolah/jadwal_mata_pelajaran';
import { computed, ref, watch } from 'vue';
import {
  getApiErrorMessage,
  type TahunAjaranOption,
} from '../utils';

type LegacySchedule = {
  id: number;
  day: string;
  start_time: string;
  end_time: string;
  subject?: { name: string };
  pegawai?: { name: string };
  kelas?: { name: string };
};

const props = defineProps<{
  show: boolean;
  schedule: LegacySchedule | null;
  years: TahunAjaranOption[];
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved', message: string): void;
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const selectedYearId = ref<number | string>('');
const targetYear = computed(
  () =>
    props.years.find(
      (year) => String(year.id) === String(selectedYearId.value),
    ) ?? null,
);
const errors = ref<Record<string, string>>({});
const isSubmitting = ref(false);

watch(
  () => props.show,
  (show) => {
    if (show) {
      selectedYearId.value = '';
      errors.value = {};
    }
  },
  { immediate: true },
);

const handleSubmit = async () => {
  if (isSubmitting.value || !props.schedule) return;
  if (!targetYear.value) {
    errors.value = {
      tahun_ajaran_id: 'Pilih tahun ajaran tujuan terlebih dahulu.',
    };
    return;
  }
  errors.value = {};

  isSubmitting.value = true;
  try {
    const response = await jadwalMataPelajaranService.assignAcademicYear(
      String(props.schedule.id),
      targetYear.value.id,
    );
    emit(
      'saved',
      response.message ??
        `Jadwal berhasil ditetapkan ke ${targetYear.value.name ?? 'tahun ajaran tujuan'}.`,
    );
  } catch (error) {
    displayNotification(
      getApiErrorMessage(
        error,
        'Gagal menetapkan tahun ajaran pada jadwal.',
      ),
      'error',
    );
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    title="Tetapkan Tahun Ajaran Jadwal Lama"
    size="max-w-lg"
    :loading="isSubmitting"
    submit-label="Tetapkan Tahun"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div class="space-y-5">
      <div class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Tahun tidak ditebak otomatis. Jadwal dengan ID yang sama akan dipertahankan
        beserta semua referensi absensinya.
      </div>

      <div v-if="schedule" class="rounded-xl border border-slate-200 p-4">
        <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Ringkasan jadwal
        </p>
        <dl class="grid grid-cols-[7.5rem_1fr] gap-y-2 text-sm">
          <dt class="text-slate-500">Mata pelajaran</dt>
          <dd class="font-semibold text-slate-800">
            {{ schedule.subject?.name ?? '-' }}
          </dd>
          <dt class="text-slate-500">Guru</dt>
          <dd class="font-semibold text-slate-800">
            {{ schedule.pegawai?.name ?? '-' }}
          </dd>
          <dt class="text-slate-500">Kelas</dt>
          <dd class="font-semibold text-slate-800">
            {{ schedule.kelas?.name ?? '-' }}
          </dd>
          <dt class="text-slate-500">Hari dan waktu</dt>
          <dd class="font-semibold capitalize text-slate-800">
            {{ schedule.day }}, {{ schedule.start_time }}–{{ schedule.end_time }}
          </dd>
        </dl>
      </div>

      <SelectFieldCustom
        v-model="selectedYearId"
        id="legacy-target-year"
        label="Tahun Ajaran Tujuan"
        :options="years"
        placeholder="Pilih tahun ajaran"
        required
        :error="errors.tahun_ajaran_id"
      />

      <div
        v-if="targetYear"
        class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
      >
        Konfirmasi tujuan:
        <strong>{{ targetYear.name ?? 'Tahun tanpa nama' }}</strong>
        ({{ targetYear.start_date }} sampai {{ targetYear.end_date }}).
        Sistem akan menolak penetapan jika ada absensi di luar rentang ini.
      </div>
    </div>
  </BaseFormModal>

  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message="notificationMessage"
    @close="hideNotification"
  />
</template>
