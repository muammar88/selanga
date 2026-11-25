<script setup lang="ts">
import InputCheckbox from '@/components/Form/InputCheckbox.vue';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import {
  jadwalAbsensiUmumService,
  type JadwalAbsensiUmum,
  type JadwalAbsensiUmumCreatePayload,
  type JadwalAbsensiUmumSummary,
  type JadwalAbsensiUmumUpdatePayload,
} from '@/service/sekolah/jadwal_absensi_umum';
import { computed, ref, watch } from 'vue';
import {
  DAY_OPTIONS,
  formatJadwalDays,
  getApiErrorMessage,
  normalizeJadwalName,
  sortJadwalDays,
  validateJadwalForm,
  type JadwalFormValues,
} from '../jadwal-absensi-umum.utils';

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: JadwalAbsensiUmum | null;
  activeTypes: JadwalAbsensiUmumSummary[];
  typesLoading: boolean;
  typesError: string;
}>();

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'saved', message: string): void;
  (event: 'retry-types'): void;
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const emptyForm = (): JadwalFormValues => ({
  jenis_absensi_umum_id: '',
  days_of_week: [1],
  name: '',
  start_time: '',
  tolerance_minutes: 0,
  end_time: '',
  is_active: true,
});

const form = ref<JadwalFormValues>(emptyForm());
const errors = ref<Record<string, string>>({});
const isSubmitting = ref(false);
let submissionSequence = 0;

const typeOptions = computed<JadwalAbsensiUmumSummary[]>(() => {
  const options = props.activeTypes.map((item) => ({ ...item, is_active: true }));
  const original = props.initialData?.jenis_absensi_umum;

  if (original && !options.some((option) => option.id === original.id)) {
    options.push({ ...original });
  }

  return options;
});

const selectedOriginalType = computed(() => {
  const original = props.initialData?.jenis_absensi_umum;
  return original?.id === Number(form.value.jenis_absensi_umum_id) ? original : null;
});

const retainsInactiveType = computed(
  () =>
    props.mode === 'edit' &&
    Boolean(selectedOriginalType.value) &&
    selectedOriginalType.value?.is_active === false,
);

const affectedDays = computed(() => formatJadwalDays(form.value.days_of_week));

const canSubmit = computed(
  () =>
    !props.typesLoading &&
    !props.typesError &&
    typeOptions.value.length > 0 &&
    !(props.mode === 'add' && props.activeTypes.length === 0),
);

const typeAvailabilityMessage = computed(() => {
  if (props.typesError) {
    return props.typesError;
  }

  if (props.typesLoading) {
    return 'Memuat pilihan jenis absensi...';
  }

  if (props.mode === 'add' && props.activeTypes.length === 0) {
    return 'Belum ada jenis absensi aktif. Buat atau aktifkan Jenis Absensi Umum terlebih dahulu.';
  }

  return '';
});

function hydrateForm() {
  submissionSequence += 1;
  if (props.mode === 'edit' && props.initialData) {
    form.value = {
      jenis_absensi_umum_id: props.initialData.jenis_absensi_umum_id,
      days_of_week: sortJadwalDays(props.initialData.days_of_week),
      name: props.initialData.name,
      start_time: props.initialData.start_time,
      tolerance_minutes: props.initialData.tolerance_minutes,
      end_time: props.initialData.end_time,
      is_active: props.initialData.is_active,
    };
  } else {
    form.value = emptyForm();
  }

  errors.value = {};
  isSubmitting.value = false;
  hideNotification();
}

watch(
  () => [props.show, props.mode, props.initialData] as const,
  ([show]) => {
    if (show) {
      hydrateForm();
    }
  },
  { immediate: true },
);

watch(
  form,
  () => {
    if (errors.value.server) {
      errors.value = { ...errors.value, server: '' };
    }
  },
  { deep: true },
);

function validateForm(): boolean {
  const nextErrors = validateJadwalForm(form.value);
  const selectedTypeId = Number(form.value.jenis_absensi_umum_id);
  const selectedType = typeOptions.value.find((option) => option.id === selectedTypeId);

  if (!selectedType) {
    nextErrors.jenis_absensi_umum_id = 'Jenis absensi yang dipilih tidak tersedia.';
  } else if (
    props.mode === 'add' &&
    props.activeTypes.every((option) => option.id !== selectedTypeId)
  ) {
    nextErrors.jenis_absensi_umum_id = 'Pilih jenis absensi yang masih aktif.';
  } else if (
    props.mode === 'edit' &&
    props.initialData &&
    selectedTypeId !== props.initialData.jenis_absensi_umum_id &&
    props.activeTypes.every((option) => option.id !== selectedTypeId)
  ) {
    nextErrors.jenis_absensi_umum_id = 'Jenis absensi pengganti harus aktif.';
  }

  errors.value = nextErrors;
  return Object.keys(nextErrors).length === 0;
}

async function handleSubmit() {
  if (isSubmitting.value || !canSubmit.value || !validateForm()) {
    return;
  }

  const commonPayload = {
    jenis_absensi_umum_id: Number(form.value.jenis_absensi_umum_id),
    days_of_week: sortJadwalDays(form.value.days_of_week),
    name: normalizeJadwalName(form.value.name),
    start_time: form.value.start_time,
    tolerance_minutes: Number(form.value.tolerance_minutes),
    end_time: form.value.end_time,
    is_active: form.value.is_active,
  };
  const successMessage =
    props.mode === 'add'
      ? 'Jadwal absensi umum berhasil ditambahkan.'
      : 'Jadwal absensi umum berhasil diperbarui.';

  const sequence = ++submissionSequence;
  isSubmitting.value = true;
  try {
    if (props.mode === 'add') {
      const payload: JadwalAbsensiUmumCreatePayload = commonPayload;
      await jadwalAbsensiUmumService.create(payload);
    } else if (props.initialData) {
      const payload: JadwalAbsensiUmumUpdatePayload = commonPayload;
      await jadwalAbsensiUmumService.update(props.initialData.id, payload);
    }

    if (sequence === submissionSequence) {
      emit('saved', successMessage);
    }
  } catch (error) {
    if (sequence !== submissionSequence) {
      return;
    }
    const message = getApiErrorMessage(error, 'Gagal menyimpan jadwal absensi umum.');
    errors.value = { ...errors.value, server: message };
    displayNotification(message, 'error');
  } finally {
    if (sequence === submissionSequence) {
      isSubmitting.value = false;
    }
  }
}

function closeModal() {
  if (!isSubmitting.value) {
    emit('close');
  }
}
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Jadwal Absensi Umum' : 'Edit Jadwal Absensi Umum'"
    size="max-w-3xl"
    :loading="isSubmitting"
    :submit-label="canSubmit ? (mode === 'add' ? 'Tambah Jadwal' : 'Simpan Perubahan') : ''"
    @close="closeModal"
    @cancel="closeModal"
    @submit="handleSubmit"
  >
    <div class="space-y-5">
      <div
        v-if="errors.server"
        class="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        role="alert"
      >
        {{ errors.server }}
      </div>

      <div
        v-if="typeAvailabilityMessage"
        class="flex flex-col gap-3 rounded-lg border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
        :class="
          typesError
            ? 'border-rose-200 bg-rose-50 text-rose-700'
            : 'border-amber-200 bg-amber-50 text-amber-800'
        "
        role="status"
      >
        <span>{{ typeAvailabilityMessage }}</span>
        <button
          v-if="typesError"
          type="button"
          class="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400"
          @click="$emit('retry-types')"
        >
          Coba lagi
        </button>
      </div>

      <div
        v-if="retainsInactiveType"
        class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        role="status"
      >
        Jenis absensi ini sudah nonaktif. Jenis lama tetap boleh dipertahankan, tetapi jadwal hanya
        efektif jika jenis tersebut diaktifkan kembali.
      </div>

      <div class="grid grid-cols-1 gap-4">
        <SelectField
          v-model="form.jenis_absensi_umum_id"
          id="jadwal-jenis-absensi"
          label="Jenis Absensi"
          placeholder="Pilih jenis absensi"
          :options="typeOptions"
          :required="true"
          :disabled="isSubmitting || typesLoading || Boolean(typesError)"
          :error="errors.jenis_absensi_umum_id"
          note="Pilihan penggantian hanya berisi jenis absensi aktif."
        >
        </SelectField>
      </div>

      <fieldset
        class="rounded-xl border border-gray-200 p-4"
        :aria-invalid="Boolean(errors.days_of_week)"
        aria-describedby="jadwal-hari-help jadwal-hari-error"
      >
        <legend class="px-1 text-sm font-medium text-gray-700">
          Hari <span class="text-red-500">*</span>
        </legend>
        <div class="mt-2 flex flex-wrap gap-x-5 gap-y-3">
          <label
            v-for="day in DAY_OPTIONS"
            :key="day.id"
            class="inline-flex min-h-[32px] cursor-pointer items-center gap-2 rounded-lg px-1 text-sm text-gray-700 focus-within:outline-none focus-within:ring-2 focus-within:ring-seulanga-primary focus-within:ring-offset-2"
            :class="{ 'cursor-not-allowed opacity-60': isSubmitting }"
          >
            <input
              v-model="form.days_of_week"
              type="checkbox"
              :value="day.id"
              :disabled="isSubmitting"
              class="h-4 w-4 rounded border-gray-300 text-seulanga-primary focus:ring-seulanga-primary"
            />
            <span>{{ day.name }}</span>
          </label>
        </div>
        <p v-if="errors.days_of_week" id="jadwal-hari-error" class="mt-2 text-sm text-red-500">
          {{ errors.days_of_week }}
        </p>
        <p id="jadwal-hari-help" class="mt-2 text-xs leading-5 text-gray-600">
          Pengaturan ini berlaku untuk semua hari yang dipilih. Buat jadwal terpisah jika jam atau
          toleransinya berbeda.
        </p>
      </fieldset>

      <InputText
        v-model="form.name"
        id="jadwal-nama-sesi"
        label="Nama Sesi"
        placeholder="Contoh: Salat Subuh"
        :maxlength="100"
        :required="true"
        :disabled="isSubmitting"
        :error="errors.name"
      />

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <InputText
          v-model="form.start_time"
          id="jadwal-jam-mulai"
          label="Jam Mulai"
          type="time"
          :required="true"
          :disabled="isSubmitting"
          :error="errors.start_time"
        />

        <div>
          <label for="jadwal-toleransi" class="mb-2 block text-sm font-medium text-gray-700">
            Toleransi (Menit)
            <span class="text-red-500">*</span>
          </label>
          <input
            id="jadwal-toleransi"
            v-model.number="form.tolerance_minutes"
            type="number"
            min="0"
            step="1"
            :disabled="isSubmitting"
            class="min-h-[42px] w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-700 shadow-sm transition-all duration-200 focus:border-seulanga-primary focus:outline-none focus:ring-2 focus:ring-seulanga-primary disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500 disabled:opacity-80"
            :class="{
              'border-red-500 focus:border-red-400 focus:ring-red-400': errors.tolerance_minutes,
            }"
            :aria-invalid="Boolean(errors.tolerance_minutes)"
            aria-describedby="jadwal-toleransi-help jadwal-toleransi-error"
          />
          <p
            v-if="errors.tolerance_minutes"
            id="jadwal-toleransi-error"
            class="mt-1 text-sm text-red-500"
          >
            {{ errors.tolerance_minutes }}
          </p>
          <p id="jadwal-toleransi-help" class="mt-2 text-xs text-gray-600">
            Dihitung sejak jam mulai.
          </p>
        </div>

        <InputText
          v-model="form.end_time"
          id="jadwal-jam-selesai"
          label="Jam Selesai"
          type="time"
          :required="true"
          :disabled="isSubmitting"
          :error="errors.end_time"
        />
      </div>

      <InputCheckbox
        v-model="form.is_active"
        id="jadwal-aktif"
        :label_status="false"
        text="Aktif"
        :disabled="isSubmitting"
        :error="errors.is_active"
      />

      <p class="rounded-lg bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
        <template v-if="mode === 'edit' && affectedDays">
          Perubahan ini berlaku untuk <strong>{{ affectedDays }}</strong
          >. Toleransi dihitung sejak jam mulai; fitur ini belum menjalankan sesi atau menandai Alpa
          otomatis.
        </template>
        <template v-else>
          Toleransi dihitung sejak jam mulai. Jadwal ini mengatur waktu kegiatan mingguan; fitur ini
          belum menjalankan sesi atau menandai Alpa otomatis.
        </template>
      </p>
    </div>
  </BaseFormModal>

  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message="notificationMessage"
    @close="hideNotification"
  />
</template>
