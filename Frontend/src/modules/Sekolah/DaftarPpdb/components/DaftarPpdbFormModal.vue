<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
import { findUniqueActiveAcademicYear, type TahunAjaranOption } from '@/utils/tahun-ajaran';

import PrimaryButtonLight from '@/components/Button/PrimaryButtonLight.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import IconPlus from '@/components/Icons/IconPlus.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';

import { ref, watch } from 'vue';
import { ppdbService } from '@/service/sekolah/ppdb';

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

const uuid = localStorage.getItem('uuid') || '';
const errors = ref<Record<string, string>>({});
const tahunAjaranOptions = ref<Array<Pick<TahunAjaranOption, 'id' | 'name'>>>([
  { id: 0, name: '-- Pilih Tahun Ajaran --' },
]);

const defaultForm = () => ({
  name: '',
  description: '',
  tahun_ajaran_id: 0,
  start_date: '',
  end_date: '',
  jadwal_note: '',
  whatsapp: '',
  alur: [{ title: '', description: '', status: 'active', icon: '' }] as any[],
});

const statusOptions = ref([
  { id: 'active', name: 'Aktif' },
  { id: 'process', name: 'Proses' },
  { id: 'done', name: 'Selesai' },
]);

const form = ref(defaultForm());
const isLoadingData = ref(false);
const isLoadingOptions = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      const options = await fetchOptions();
      if (props.mode === 'edit' && props.initialData) {
        isLoadingData.value = true;
        try {
          const response = await ppdbService.getById(props.initialData.id.toString());
          const data = response.data;

          form.value = {
            name: data.name ?? '',
            description: data.description ?? '',
            tahun_ajaran_id: data.tahun_ajaran_id ?? 0,
            start_date: data.start_date ? data.start_date.split('T')[0] : '',
            end_date: data.end_date ? data.end_date.split('T')[0] : '',
            jadwal_note: data.jadwal_note ?? '',
            whatsapp: data.whatsapp ?? '',
            alur:
              data.ppdbAlur && data.ppdbAlur.length > 0
                ? data.ppdbAlur.map((a: any) => ({
                    title: a.title,
                    description: a.description,
                    status: a.status,
                    icon: a.icon || '',
                  }))
                : [{ title: '', description: '', status: 'active', icon: '' }],
          };
        } catch {
          resetForm();
        } finally {
          isLoadingData.value = false;
        }
      } else {
        resetForm();
        const activeYear = findUniqueActiveAcademicYear(options);
        if (activeYear) {
          form.value.tahun_ajaran_id = activeYear.id;
        }
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (form.value.name.trim() === '') {
    errors.value.name = 'Nama ppdb tidak boleh kosong.';
    isValid = false;
  }

  if (!form.value.tahun_ajaran_id) {
    errors.value.tahun_ajaran = 'Pilih tahun ajaran.';
    isValid = false;
  }

  form.value.alur.forEach((item, index) => {
    if (!item.title || item.title.trim() === '') {
      errors.value[`alur_${index}_title`] = 'Judul tahapan wajib diisi';
      isValid = false;
    }
    if (!item.description || item.description.trim() === '') {
      errors.value[`alur_${index}_description`] = 'Deskripsi tahapan wajib diisi';
      isValid = false;
    }
  });

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    name: form.value.name,
    description: form.value.description,
    tahun_ajaran_id: form.value.tahun_ajaran_id,
    start_date: form.value.start_date,
    end_date: form.value.end_date,
    jadwal_note: form.value.jadwal_note,
    whatsapp: form.value.whatsapp,
    alur: form.value.alur.map((item, index) => ({
      num: index + 1,
      title: item.title,
      description: item.description,
      status: item.status,
      icon: item.icon || undefined,
    })),
  };

  try {
    if (props.mode === 'add') {
      await ppdbService.create(payload);
      displayNotification('PPDB baru berhasil ditambahkan', 'success');
    } else {
      await ppdbService.update(props.initialData.id.toString(), payload);
      displayNotification('Data PPDB berhasil diperbarui', 'success');
    }
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data ppdb', 'error');
  } finally {
    emit('close');
    resetForm();
  }
};

const fetchOptions = async (): Promise<TahunAjaranOption[]> => {
  isLoadingOptions.value = true;
  try {
    const res = await tahunAjaranService.getAllOption();
    const options = res.data.list ?? [];
    tahunAjaranOptions.value = [];
    tahunAjaranOptions.value.push({ id: 0, name: '--- Pilih Tahun Ajaran ---' }, ...options);
    return options;
  } catch (error) {
    console.error('Failed to fetch options:', error);
    tahunAjaranOptions.value = [{ id: 0, name: '--- Pilih Tahun Ajaran ---' }];
    return [];
  } finally {
    isLoadingOptions.value = false;
  }
};

const addAlur = () => {
  form.value.alur.push({ title: '', description: '', status: 'active', icon: '' });
};

const removeAlur = (index: number) => {
  form.value.alur.splice(index, 1);
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah PPDB Baru' : 'Edit PPDB'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah PPDB Baru' : 'Perbaharui PPDB'"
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
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>
    <div v-else class="space-y-5">
      <div class="grid grid-cols-1 gap-5">
        <InputText
          v-model="form.name"
          id="ppdb-name"
          label="Nama PPDB"
          placeholder="Masukkan nama ppdb"
          required
          :errorMessage="errors?.name"
        />
        <SelectFieldCustom
          v-model="form.tahun_ajaran_id"
          id="schedule-day"
          label="Tahun Ajaran"
          :options="tahunAjaranOptions"
          placeholder="Pilih Tahun Ajaran"
          required
          :error="errors?.tahun_ajaran"
        />
        <TextArea
          v-model="form.description"
          id="ppdb-description"
          label="Deskripsi PPDB"
          placeholder="Masukkan deskripsi ppdb"
          required
          :errorMessage="errors?.description"
        />
        <TextArea
          v-model="form.jadwal_note"
          id="ppdb-jadwal-note"
          label="Catatan Jadwal (Opsional)"
          placeholder="Jadwal dapat berubah sewaktu-waktu..."
          :rows="2"
        />
        <InputText
          v-model="form.whatsapp"
          id="ppdb-whatsapp"
          label="Nomor WhatsApp (Opsional)"
          placeholder="Contoh: 6281234567890"
        />
        <div class="grid grid-cols-2 gap-5">
          <InputText
            v-model="form.start_date"
            id="schedule-start-date"
            label="Tanggal Mulai"
            type="date"
            required
            :errorMessage="errors?.start_date"
          />
          <InputText
            v-model="form.end_date"
            id="schedule-end-date"
            label="Tanggal Selesai"
            type="date"
            required
            :errorMessage="errors?.end_date"
          />
        </div>

        <div class="mt-6 border-t border-gray-100 pt-6">
          <div class="flex justify-between items-center mb-4">
            <label class="block text-sm font-semibold school-theme-accent"> Alur Pendaftaran </label>
            <PrimaryButtonLight
              @click="addAlur"
              class="text-xs flex items-center gap-1 py-1.5 px-3"
            >
              <IconPlus class="w-3 h-3" /> Tambah Tahapan
            </PrimaryButtonLight>
          </div>

          <div class="space-y-4">
            <div
              v-for="(item, index) in form.alur"
              :key="index"
              class="relative bg-gray-50 border border-gray-200 rounded-xl p-4"
            >
              <div
                class="school-theme-accent-bg absolute -left-3 -top-3 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-md"
              >
                {{ index + 1 }}
              </div>
              <div v-if="form.alur.length > 1" class="absolute -right-3 -top-3">
                <DangerButton
                  @click="removeAlur(index)"
                  title="Hapus Tahapan"
                  class="!w-8 !h-8 !rounded-full shadow-sm !p-0"
                >
                  <DeleteIcon class="w-4 h-4" />
                </DangerButton>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputText
                  v-model="item.title"
                  :id="`alur-title-${index}`"
                  label="Judul Tahapan"
                  placeholder="Misal: Pendaftaran Online"
                  required
                  :errorMessage="errors?.[`alur_${index}_title`]"
                />

                <SelectFieldCustom
                  v-model="item.status"
                  :id="`alur-status-${index}`"
                  label="Status"
                  :options="statusOptions"
                  placeholder="Pilih Status"
                />
              </div>

              <div class="mt-4">
                <TextArea
                  v-model="item.description"
                  :id="`alur-description-${index}`"
                  label="Deskripsi"
                  placeholder="Penjelasan tahapan ini..."
                  required
                  :errorMessage="errors?.[`alur_${index}_description`]"
                  rows="2"
                />
              </div>
            </div>
            <div
              v-if="form.alur.length === 0"
              class="text-center py-6 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl"
            >
              Belum ada tahapan alur yang ditambahkan.
            </div>
          </div>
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

<style scoped>
.school-theme-accent-bg {
  background: var(--school-secondary);
  color: var(--school-on-secondary);
}
</style>
