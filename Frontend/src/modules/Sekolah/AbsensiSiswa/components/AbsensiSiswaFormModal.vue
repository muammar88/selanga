<script setup lang="ts">
import { ref, watch } from 'vue';
import { absensiSiswaService } from '@/service/sekolah/absensi_siswa';
import { siswaService } from '@/service/sekolah/siswa';
import { jadwalMataPelajaranService } from '@/service/sekolah/jadwal_mata_pelajaran';
import BaseFormModal from '@/components/Modal/Form.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import SelectField from '@/components/Form/SelectField.vue';
import Notification from '@/components/Modal/Notification.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import { useNotification } from '@/composables/useNotification';

const props = defineProps<{
  show: boolean;
  loading: boolean;
}>();

const emit = defineEmits(['close', 'success']);

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const errors = ref<Record<string, string>>({});
const isLoadingData = ref(false);
const isLoadingSchedules = ref(false);
const isSubmitting = ref(false);
const scheduleError = ref('');
const scheduleContext = ref('');
let latestScheduleRequest = 0;

const localToday = () => {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
};

const defaultForm = () => ({
  siswa_id: '' as number | string,
  subject_schedule_id: '' as number | string,
  presensi_date: localToday(),
  status: 'HADIR',
  note: '',
});

const form = ref(defaultForm());

const statusOptions = [
  { id: 'HADIR', name: 'Hadir' },
  { id: 'IZIN', name: 'Izin' },
  { id: 'SAKIT', name: 'Sakit' },
  { id: 'ALPHA', name: 'Alpha' },
];

const siswaOptions = ref<any[]>([]);
const scheduleOptions = ref<any[]>([]);

const getErrorMessage = (error: unknown, fallback: string) => {
  const message = (
    error as { response?: { data?: { message?: unknown } } }
  )?.response?.data?.message;
  if (typeof message === 'string' && message.trim()) return message;
  if (Array.isArray(message) && typeof message[0] === 'string') {
    return message[0];
  }
  return fallback;
};

const fetchStudents = async () => {
  isLoadingData.value = true;
  try {
    const response = await siswaService.getAll('', 100, 1);
    siswaOptions.value = response.data.list.map((student: any) => ({
      id: student.id,
      name: student.name,
    }));
  } catch (error) {
    displayNotification(
      getErrorMessage(error, 'Gagal memuat daftar siswa.'),
      'error',
    );
  } finally {
    isLoadingData.value = false;
  }
};

const fetchSchedules = async () => {
  const requestId = ++latestScheduleRequest;
  scheduleOptions.value = [];
  form.value.subject_schedule_id = '';
  scheduleError.value = '';
  scheduleContext.value = '';
  if (!form.value.siswa_id || !form.value.presensi_date) return;

  isLoadingSchedules.value = true;
  try {
    const studentResponse = await siswaService.getById(
      form.value.siswa_id as number | string,
    );
    const kelasId = studentResponse.data?.kelas_id;
    if (!kelasId) {
      throw new Error('Siswa belum memiliki kelas.');
    }
    const response = await jadwalMataPelajaranService.getAttendanceOptions(
      kelasId,
      form.value.presensi_date,
    );
    if (requestId !== latestScheduleRequest) return;

    const options = response.data.list.map((schedule: any) => ({
      id: schedule.id,
      name: `${schedule.subject?.name || ''} - ${
        schedule.pegawai?.name || ''
      } (${schedule.start_time}-${schedule.end_time})`,
    }));
    scheduleOptions.value = options;
    if (response.data.academic_year) {
      scheduleContext.value = `${response.data.academic_year.name} • ${
        studentResponse.data?.name ?? 'Siswa'
      }`;
    } else {
      scheduleError.value =
        'Tidak ada tahun ajaran yang mencakup tanggal presensi ini.';
    }
  } catch (error) {
    if (requestId !== latestScheduleRequest) return;
    scheduleError.value = getErrorMessage(
      error,
      'Gagal memuat jadwal yang sesuai dengan tanggal dan kelas siswa.',
    );
  } finally {
    if (requestId === latestScheduleRequest) {
      isLoadingSchedules.value = false;
    }
  }
};

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
  scheduleOptions.value = [];
  scheduleError.value = '';
  scheduleContext.value = '';
};

watch(
  () => props.show,
  (show) => {
    if (show) {
      resetForm();
      fetchStudents();
    } else {
      latestScheduleRequest += 1;
    }
  },
);

watch(
  () => [form.value.siswa_id, form.value.presensi_date],
  () => {
    if (props.show) {
      fetchSchedules();
    }
  },
);

const validateForm = () => {
  const nextErrors: Record<string, string> = {};
  if (!form.value.siswa_id) {
    nextErrors.siswa_id = 'Siswa wajib dipilih.';
  }
  if (!form.value.subject_schedule_id) {
    nextErrors.subject_schedule_id = 'Jadwal pelajaran wajib dipilih.';
  }
  if (!form.value.presensi_date) {
    nextErrors.presensi_date = 'Tanggal wajib diisi.';
  }
  errors.value = nextErrors;
  return Object.keys(nextErrors).length === 0;
};

const handleSubmit = async () => {
  if (isSubmitting.value || props.loading) return;
  if (!validateForm()) return;

  isSubmitting.value = true;
  try {
    const payload = {
      ...form.value,
      siswa_id: Number(form.value.siswa_id),
      subject_schedule_id: Number(form.value.subject_schedule_id),
    };
    await absensiSiswaService.create(payload);
    displayNotification('Absensi berhasil ditambahkan', 'success');
    emit('success');
    emit('close');
    resetForm();
  } catch (error) {
    displayNotification(
      getErrorMessage(error, 'Gagal menyimpan absensi'),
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
    title="Tambah Absensi Siswa"
    size="max-w-2xl"
    :loading="loading || isLoadingData || isLoadingSchedules || isSubmitting"
    submit-label="Simpan Absensi"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div
      v-if="isLoadingData"
      class="flex items-center justify-center py-20"
    >
      <LoadingSpinner label="Mengambil data..." />
    </div>
    <div v-else class="space-y-5">
      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
        <SelectField
          v-model="form.siswa_id"
          id="absensi-siswa"
          label="Pilih Siswa"
          placeholder="Pilih Siswa"
          :options="siswaOptions"
          required
          :error="errors.siswa_id"
        />

        <InputText
          v-model="form.presensi_date"
          type="date"
          id="absensi-date"
          label="Tanggal Kehadiran"
          required
          :errorMessage="errors.presensi_date"
        />
      </div>

      <div
        v-if="scheduleContext"
        class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
      >
        Konteks jadwal: <strong>{{ scheduleContext }}</strong>
      </div>
      <div
        v-if="scheduleError"
        class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        role="alert"
      >
        {{ scheduleError }}
      </div>

      <SelectField
        v-model="form.subject_schedule_id"
        id="absensi-jadwal"
        label="Pilih Jadwal Pelajaran"
        :placeholder="
          isLoadingSchedules
            ? 'Memuat jadwal...'
            : 'Pilih jadwal pada tanggal ini'
        "
        :options="scheduleOptions"
        required
        :error="errors.subject_schedule_id"
      />

      <SelectField
        v-model="form.status"
        id="absensi-status"
        label="Status Kehadiran"
        :options="statusOptions"
        required
        :error="errors.status"
      />

      <TextArea
        v-model="form.note"
        id="absensi-note"
        label="Catatan / Keterangan (Opsional)"
        placeholder="Tambahkan catatan jika ada"
        :rows="3"
        :error="errors.note"
      />
    </div>
  </BaseFormModal>

  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>
