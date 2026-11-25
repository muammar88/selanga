<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { useNotification } from '@/composables/useNotification';
import { daftarRuanganService } from '@/service/sekolah/daftar_ruangan';
import {
  jadwalMataPelajaranService,
  type JadwalHari,
} from '@/service/sekolah/jadwal_mata_pelajaran';
import { mataPelajaranService } from '@/service/sekolah/mata_pelajaran';
import { pegawaiService } from '@/service/sekolah/pegawai';
import { computed, ref, watch } from 'vue';
import {
  getApiErrorMessage,
  isJadwalHari,
  JADWAL_HARI_LABELS,
} from '../utils';

type ScheduleContext = {
  tahun_ajaran_id: number;
  tahun_ajaran_name: string;
  kelas_id: number;
  kelas_name: string;
  level: number | null;
  day: JadwalHari;
};

type ScheduleRow = {
  id: number;
  subject_id: number;
  pegawai_id: number;
  tahun_ajaran_id: number | null;
  kelas_id: number;
  room_id: number;
  day: string;
  level?: number | null;
  start_time: string;
  end_time: string;
  subject?: { name: string | null };
  pegawai?: { name: string | null; photo?: string | null };
  kelas?: { name: string | null; level?: number | null };
  room?: { name: string | null };
  tahunAjaran?: { id: number; name: string | null } | null;
};

type FixedScheduleContext = {
  tahun_ajaran_id: number | null;
  tahun_ajaran_name: string;
  kelas_id: number;
  kelas_name: string;
  level: number | null;
  day: JadwalHari | null;
};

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
  initialData: ScheduleRow | null;
  context: ScheduleContext | null;
  loading?: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved', message: string): void;
}>();

const errors = ref<Record<string, string>>({});
const isSubmitting = ref(false);
const isLoadingData = ref(false);
const isLoadingOptions = ref(false);
const optionsError = ref('');
const loadedData = ref<ScheduleRow | null>(null);
const submissionContext = ref<ScheduleContext | null>(null);

const defaultForm = () => ({
  subject_id: '' as string | number,
  pegawai_id: '' as string | number,
  room_id: '' as string | number,
  start_time: '',
  end_time: '',
});

const form = ref(defaultForm());
const subjects = ref<any[]>([]);
const teachers = ref<any[]>([]);
const rooms = ref<any[]>([]);

const selectedTeacher = computed(() =>
  teachers.value.find(
    (teacher) => String(teacher.id) === String(form.value.pegawai_id),
  ),
);
const fixedContext = computed<FixedScheduleContext | null>(() => {
  if (props.mode === 'add') return submissionContext.value;
  const data = loadedData.value ?? props.initialData;
  if (!data) return null;
  return {
    tahun_ajaran_id: data.tahun_ajaran_id,
    tahun_ajaran_name: data.tahunAjaran?.name ?? 'Belum ditetapkan',
    kelas_id: data.kelas_id,
    kelas_name: data.kelas?.name ?? 'Kelas tanpa nama',
    level: data.level ?? data.kelas?.level ?? null,
    day: isJadwalHari(data.day) ? data.day : null,
  };
});
const fixedDayLabel = computed(() =>
  fixedContext.value?.day
    ? JADWAL_HARI_LABELS[fixedContext.value.day]
    : '-',
);

const fetchOptions = async () => {
  isLoadingOptions.value = true;
  optionsError.value = '';
  try {
    const [subjectResponse, teacherResponse, roomResponse] = await Promise.all([
      mataPelajaranService.getOptions(),
      pegawaiService.getOptions(),
      daftarRuanganService.getOptions(),
    ]);
    subjects.value = subjectResponse.data ?? [];
    teachers.value = teacherResponse.data ?? [];
    rooms.value = roomResponse.data ?? [];
  } catch (error) {
    optionsError.value = getApiErrorMessage(
      error,
      'Gagal memuat pilihan mata pelajaran, guru, dan ruangan.',
    );
  } finally {
    isLoadingOptions.value = false;
  }
};

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
  optionsError.value = '';
  loadedData.value = null;
  submissionContext.value = null;
};

const applyData = (data: ScheduleRow) => {
  loadedData.value = {
    ...data,
    level: data.level ?? props.initialData?.level ?? null,
  };
  form.value = {
    subject_id: data.subject_id,
    pegawai_id: data.pegawai_id,
    room_id: data.room_id,
    start_time: data.start_time,
    end_time: data.end_time,
  };
};

watch(
  () => props.show,
  async (isShow) => {
    if (!isShow) return;
    resetForm();
    submissionContext.value = props.context ? { ...props.context } : null;
    await fetchOptions();
    if (props.mode !== 'edit' || !props.initialData) return;

    isLoadingData.value = true;
    try {
      const response = await jadwalMataPelajaranService.getById(
        props.initialData.id.toString(),
      );
      applyData(response.data);
    } catch (error) {
      applyData(props.initialData);
      displayNotification(
        getApiErrorMessage(
          error,
          'Gagal mengambil detail terbaru. Isian memakai data tabel.',
        ),
        'error',
      );
    } finally {
      isLoadingData.value = false;
    }
  },
  { immediate: true },
);

const validateForm = () => {
  const nextErrors: Record<string, string> = {};
  if (!form.value.subject_id) {
    nextErrors.subject_id = 'Mata pelajaran harus dipilih.';
  }
  if (!form.value.pegawai_id) {
    nextErrors.pegawai_id = 'Guru pengampu harus dipilih.';
  }
  if (!form.value.room_id) {
    nextErrors.room_id = 'Ruangan harus dipilih.';
  }
  if (!form.value.start_time) {
    nextErrors.start_time = 'Waktu mulai harus diisi.';
  }
  if (!form.value.end_time) {
    nextErrors.end_time = 'Waktu selesai harus diisi.';
  }
  if (
    form.value.start_time &&
    form.value.end_time &&
    form.value.start_time >= form.value.end_time
  ) {
    nextErrors.end_time = 'Waktu selesai harus lebih lambat dari waktu mulai.';
  }
  if (props.mode === 'add') {
    const context = submissionContext.value;
    if (
      !context ||
      !Number.isInteger(context.tahun_ajaran_id) ||
      !Number.isInteger(context.kelas_id) ||
      !isJadwalHari(context.day)
    ) {
      nextErrors.context =
        'Konteks tahun ajaran, kelas, atau hari tidak valid. Tutup modal lalu pilih konteks kembali.';
    }
  } else if (!fixedContext.value || !fixedContext.value.day) {
    nextErrors.context =
      'Hari jadwal yang diedit tidak tersedia. Tutup modal lalu muat ulang data.';
  }
  errors.value = nextErrors;
  return Object.keys(nextErrors).length === 0;
};

const handleSubmit = async () => {
  if (isSubmitting.value || props.loading || isLoadingOptions.value) return;
  if (!validateForm() || (!props.initialData && props.mode === 'edit')) return;

  const payload = {
    subject_id: Number(form.value.subject_id),
    pegawai_id: Number(form.value.pegawai_id),
    room_id: Number(form.value.room_id),
    start_time: form.value.start_time,
    end_time: form.value.end_time,
  };

  isSubmitting.value = true;
  try {
    if (props.mode === 'add') {
      if (!submissionContext.value) return;
      const response = await jadwalMataPelajaranService.create({
        ...payload,
        tahun_ajaran_id: submissionContext.value.tahun_ajaran_id,
        kelas_id: submissionContext.value.kelas_id,
        day: submissionContext.value.day,
      });
      emit(
        'saved',
        response.message ?? 'Jadwal mata pelajaran berhasil ditambahkan.',
      );
    } else {
      if (!props.initialData) return;
      const response = await jadwalMataPelajaranService.update(
        props.initialData.id.toString(),
        payload,
      );
      emit(
        'saved',
        response.message ?? 'Jadwal mata pelajaran berhasil diperbarui.',
      );
    }
    resetForm();
  } catch (error) {
    displayNotification(
      getApiErrorMessage(error, 'Gagal menyimpan jadwal mata pelajaran.'),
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
    :title="
      mode === 'add'
        ? 'Tambah Jadwal Mata Pelajaran'
        : 'Edit Jadwal Mata Pelajaran'
    "
    size="max-w-xl"
    :loading="loading || isLoadingData || isLoadingOptions || isSubmitting"
    :submit-label="mode === 'add' ? 'Tambah Jadwal' : 'Perbaharui Jadwal'"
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
    <div
      v-if="isLoadingData || isLoadingOptions"
      class="flex items-center justify-center py-20"
    >
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <div
        v-if="fixedContext"
        class="rounded-xl border border-slate-200 bg-slate-50 p-4"
      >
        <p class="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Konteks tetap
        </p>
        <dl class="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-xs text-slate-500">Tahun Ajaran</dt>
            <dd class="font-semibold text-slate-800">
              {{ fixedContext.tahun_ajaran_name }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">Level</dt>
            <dd class="font-semibold text-slate-800">
              {{ fixedContext.level ?? '-' }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">Kelas</dt>
            <dd class="font-semibold text-slate-800">
              {{ fixedContext.kelas_name }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500">Hari</dt>
            <dd class="font-semibold text-slate-800">{{ fixedDayLabel }}</dd>
          </div>
        </dl>
        <p v-if="mode === 'edit'" class="mt-1 text-xs text-slate-500">
          Tahun ajaran, kelas, dan hari tidak dapat dipindahkan melalui edit.
        </p>
      </div>
      <p v-if="errors.context" class="text-sm text-rose-600" role="alert">
        {{ errors.context }}
      </p>

      <div
        v-if="optionsError"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3"
        role="alert"
      >
        <span class="text-sm text-rose-700">{{ optionsError }}</span>
        <button
          type="button"
          class="rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm font-semibold text-rose-700"
          @click="fetchOptions"
        >
          Coba lagi
        </button>
      </div>

      <SelectFieldCustom
        v-if="!optionsError"
        v-model="form.subject_id"
        id="schedule-subject"
        label="Mata Pelajaran"
        :options="subjects"
        placeholder="Pilih mata pelajaran"
        required
        :error="errors.subject_id"
      />

      <div v-if="!optionsError">
        <SelectFieldCustom
          v-model="form.pegawai_id"
          id="schedule-teacher"
          label="Guru Pengampu"
          :options="teachers"
          placeholder="Pilih guru pengampu"
          required
          :error="errors.pegawai_id"
        />
        <div
          v-if="selectedTeacher"
          class="mt-2 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2"
        >
          <PegawaiAvatar
            :name="selectedTeacher.name"
            :photo="selectedTeacher.photo"
            :size="32"
          />
          <span class="text-xs font-medium text-gray-600">
            {{ selectedTeacher.name }}
          </span>
        </div>
      </div>

      <SelectFieldCustom
        v-if="!optionsError"
        v-model="form.room_id"
        id="schedule-room"
        label="Ruangan"
        :options="rooms"
        placeholder="Pilih ruangan"
        required
        :error="errors.room_id"
      />

      <div v-if="!optionsError" class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <InputText
          v-model="form.start_time"
          id="schedule-start-time"
          label="Waktu Mulai"
          type="time"
          required
          :errorMessage="errors.start_time"
        />

        <InputText
          v-model="form.end_time"
          id="schedule-end-time"
          label="Waktu Selesai"
          type="time"
          required
          :errorMessage="errors.end_time"
        />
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
