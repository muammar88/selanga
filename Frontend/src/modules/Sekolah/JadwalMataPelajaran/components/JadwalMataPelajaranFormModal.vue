<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { daftarRuanganService } from '@/service/sekolah/daftar_ruangan';
import { jadwalMataPelajaranService } from '@/service/sekolah/jadwal_mata_pelajaran';
import { mataPelajaranService } from '@/service/sekolah/mata_pelajaran';
import { pegawaiService } from '@/service/sekolah/pegawai';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { computed, ref, watch } from 'vue';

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
  initialData: any | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const errors = ref<Record<string, string>>({});

const defaultForm = () => ({
  subject_id: '' as string | number,
  pegawai_id: '' as string | number,
  kelas_id: '' as string | number,
  room_id: '' as string | number,
  day: '',
  start_time: '',
  end_time: '',
});

const form = ref(defaultForm());
const isLoadingData = ref(false);
const isLoadingOptions = ref(false);

// Options State
const subjects = ref<any[]>([]);
const teachers = ref<any[]>([]);
const classes = ref<any[]>([]);
const rooms = ref<any[]>([]);
const selectedTeacher = computed(() =>
  teachers.value.find((teacher) => String(teacher.id) === String(form.value.pegawai_id)),
);
const dayOptions = [
  { id: 'senin', name: 'Senin' },
  { id: 'selasa', name: 'Selasa' },
  { id: 'rabu', name: 'Rabu' },
  { id: 'kamis', name: 'Kamis' },
  { id: 'jumat', name: 'Jumat' },
  { id: 'sabtu', name: 'Sabtu' },
  { id: 'minggu', name: 'Minggu' },
];

const fetchOptions = async () => {
  isLoadingOptions.value = true;
  try {
    const [subjRes, teachRes, classRes, roomRes] = await Promise.all([
      mataPelajaranService.getOptions(),
      pegawaiService.getOptions(),
      daftarKelasService.getOptions(),
      daftarRuanganService.getOptions(),
    ]);

    subjects.value = subjRes.data;
    teachers.value = teachRes.data;
    classes.value = classRes.data;
    rooms.value = roomRes.data;
  } catch (error) {
    console.error('Failed to fetch options:', error);
  } finally {
    isLoadingOptions.value = false;
  }
};

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await fetchOptions();
      if (props.mode === 'edit' && props.initialData) {
        isLoadingData.value = true;
        try {
          const response = await jadwalMataPelajaranService.getById(
            props.initialData.id.toString(),
          );
          const data = response.data;

          form.value = {
            subject_id: data.subject_id,
            pegawai_id: data.pegawai_id,
            kelas_id: data.kelas_id,
            room_id: data.room_id,
            day: data.day,
            start_time: data.start_time,
            end_time: data.end_time,
          };
        } catch {
          form.value = {
            subject_id: props.initialData.subject_id || '',
            pegawai_id: props.initialData.pegawai_id || '',
            kelas_id: props.initialData.kelas_id || '',
            room_id: props.initialData.room_id || '',
            day: props.initialData.day || '',
            start_time: props.initialData.start_time || '',
            end_time: props.initialData.end_time || '',
          };
        } finally {
          isLoadingData.value = false;
        }
      } else {
        resetForm();
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.subject_id) {
    errors.value.subject_id = 'Mata pelajaran harus dipilih.';
    isValid = false;
  }
  if (!form.value.pegawai_id) {
    errors.value.pegawai_id = 'Guru pengampu harus dipilih.';
    isValid = false;
  }
  if (!form.value.kelas_id) {
    errors.value.kelas_id = 'Kelas harus dipilih.';
    isValid = false;
  }
  if (!form.value.room_id) {
    errors.value.room_id = 'Ruangan harus dipilih.';
    isValid = false;
  }
  if (!form.value.day) {
    errors.value.day = 'Hari harus dipilih.';
    isValid = false;
  }
  if (!form.value.start_time) {
    errors.value.start_time = 'Waktu mulai harus diisi.';
    isValid = false;
  }
  if (!form.value.end_time) {
    errors.value.end_time = 'Waktu selesai harus diisi.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    subject_id: Number(form.value.subject_id),
    pegawai_id: Number(form.value.pegawai_id),
    kelas_id: Number(form.value.kelas_id),
    room_id: Number(form.value.room_id),
    day: form.value.day,
    start_time: form.value.start_time,
    end_time: form.value.end_time,
  };

  try {
    if (props.mode === 'add') {
      await jadwalMataPelajaranService.create(payload);
      displayNotification('Jadwal mata pelajaran baru berhasil ditambahkan', 'success');
    } else {
      await jadwalMataPelajaranService.update(props.initialData.id.toString(), payload);
      displayNotification('Data jadwal mata pelajaran berhasil diperbarui', 'success');
    }
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data jadwal mata pelajaran', 'error');
  } finally {
    emit('close');
    resetForm();
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Jadwal Mata Pelajaran Baru' : 'Edit Jadwal Mata Pelajaran'"
    :size="`max-w-xl`"
    :loading="loading || isLoadingData || isLoadingOptions"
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
    <div v-if="isLoadingData || isLoadingOptions" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <div class="grid grid-cols-1 gap-5">
        <SelectFieldCustom
          v-model="form.subject_id"
          id="schedule-subject"
          label="Mata Pelajaran"
          :options="subjects"
          placeholder="Pilih Mata Pelajaran"
          required
          :error="errors?.subject_id"
        />

        <div>
          <SelectFieldCustom
            v-model="form.pegawai_id"
            id="schedule-teacher"
            label="Guru Pengampu"
            :options="teachers"
            placeholder="Pilih Guru Pengampu"
            required
            :error="errors?.pegawai_id"
          />
          <div
            v-if="selectedTeacher"
            class="mt-2 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2"
          >
            <PegawaiAvatar :name="selectedTeacher.name" :photo="selectedTeacher.photo" :size="32" />
            <span class="text-xs font-medium text-gray-600">
              {{ selectedTeacher.name }}
            </span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-5">
          <SelectFieldCustom
            v-model="form.kelas_id"
            id="schedule-class"
            label="Kelas"
            :options="classes"
            placeholder="Pilih Kelas"
            required
            :error="errors?.kelas_id"
          />

          <SelectFieldCustom
            v-model="form.room_id"
            id="schedule-room"
            label="Ruangan"
            :options="rooms"
            placeholder="Pilih Ruangan"
            required
            :error="errors?.room_id"
          />
        </div>

        <SelectFieldCustom
          v-model="form.day"
          id="schedule-day"
          label="Hari"
          :options="dayOptions"
          placeholder="Pilih Hari"
          required
          :error="errors?.day"
        />

        <div class="grid grid-cols-2 gap-5">
          <InputText
            v-model="form.start_time"
            id="schedule-start-time"
            label="Waktu Mulai"
            type="time"
            required
            :errorMessage="errors?.start_time"
          />

          <InputText
            v-model="form.end_time"
            id="schedule-end-time"
            label="Waktu Selesai"
            type="time"
            required
            :errorMessage="errors?.end_time"
          />
        </div>
      </div>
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
