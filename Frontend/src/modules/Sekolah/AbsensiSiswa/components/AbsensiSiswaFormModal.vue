<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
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

const defaultForm = () => ({
  siswa_id: '' as number | string,
  subject_schedule_id: '' as number | string,
  presensi_date: new Date().toISOString().split('T')[0],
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

const fetchData = async () => {
  isLoadingData.value = true;
  try {
    const [resSiswa, resSchedule] = await Promise.all([
      siswaService.getAll('', 100, 1),
      jadwalMataPelajaranService.getAll('', 100, 1),
    ]);
    siswaOptions.value = resSiswa.data.list.map((s: any) => ({
      id: s.id,
      name: s.name,
    }));
    scheduleOptions.value = resSchedule.data.list.map((s: any) => ({
      id: s.id,
      name: `${s.subject?.name || ''} - ${s.pegawai?.name || ''} (${s.start_time}-${s.end_time})`,
    }));
  } catch (error) {
    console.error('Error fetching options', error);
  } finally {
    isLoadingData.value = false;
  }
};

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      resetForm();
      fetchData();
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.siswa_id) {
    errors.value.siswa_id = 'Siswa wajib dipilih.';
    isValid = false;
  }

  if (!form.value.subject_schedule_id) {
    errors.value.subject_schedule_id = 'Jadwal pelajaran wajib dipilih.';
    isValid = false;
  }

  if (!form.value.presensi_date) {
    errors.value.presensi_date = 'Tanggal wajib diisi.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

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
    console.error('Error submitting absensi:', error);
    displayNotification('Gagal menyimpan absensi', 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    title="Tambah Absensi Siswa"
    size="max-w-2xl"
    :loading="loading || isLoadingData"
    submit-label="Simpan Absensi"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data..." />
    </div>
    <div v-else class="space-y-5">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SelectField
          v-model="form.siswa_id"
          id="absensi-siswa"
          label="Pilih Siswa"
          placeholder="Pilih Siswa"
          :options="siswaOptions"
          required
          :error="errors?.siswa_id"
        />

        <SelectField
          v-model="form.subject_schedule_id"
          id="absensi-jadwal"
          label="Pilih Jadwal Pelajaran"
          placeholder="Pilih Pelajaran"
          :options="scheduleOptions"
          required
          :error="errors?.subject_schedule_id"
        />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          v-model="form.presensi_date"
          type="date"
          id="absensi-date"
          label="Tanggal Kehadiran"
          required
          :errorMessage="errors?.presensi_date"
        />

        <SelectField
          v-model="form.status"
          id="absensi-status"
          label="Status Kehadiran"
          :options="statusOptions"
          required
          :error="errors?.status"
        />
      </div>

      <TextArea
        v-model="form.note"
        id="absensi-note"
        label="Catatan / Keterangan (Opsional)"
        placeholder="Tambahkan catatan jika ada"
        :rows="3"
        :error="errors?.note"
      />
    </div>
  </BaseFormModal>

  <!-- Notification Modal -->
  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>
