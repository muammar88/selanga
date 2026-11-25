<script setup lang="ts">
import { ref, watch } from 'vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import InputText from '@/components/Form/InputText.vue';
import PrimaryButtonLight from '@/components/Button/PrimaryButtonLight.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import { useNotification } from '@/composables/useNotification';
import Notification from '@/components/Modal/Notification.vue';
import { jalurPpdbService } from '@/service/sekolah/jalur_ppdb';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';

const { displayNotification, showNotification, notificationType, notificationMessage, hideNotification } = useNotification();

const props = defineProps<{
  show: boolean;
  jalur: any | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'success'): void;
}>();

const isSubmitting = ref(false);

interface JadwalItem {
  kegiatan: string;
  tgl: string;
  type: string | null;
}

const jadwalList = ref<JadwalItem[]>([]);

watch(
  () => props.show,
  (isShow) => {
    if (isShow && props.jalur) {
      const existingData = props.jalur.jadwal || [];
      if (existingData.length > 0) {
        jadwalList.value = existingData.map((item: any) => ({ 
          kegiatan: item.kegiatan,
          tgl: item.tgl,
          type: item.type || null
        }));
      } else {
        jadwalList.value = [{ kegiatan: '', tgl: '', type: null }];
      }
    } else {
      jadwalList.value = [];
    }
  }
);

const addJadwal = () => {
  jadwalList.value.push({ kegiatan: '', tgl: '', type: null });
};

const removeJadwal = (index: number) => {
  jadwalList.value.splice(index, 1);
};

const handleSubmit = async () => {
  if (!props.jalur) return;

  const validJadwal = jadwalList.value
    .map(item => ({
      kegiatan: item.kegiatan.trim(),
      tgl: item.tgl.trim(),
      type: item.type === 'default' || item.type === '' ? null : item.type
    }))
    .filter(item => item.kegiatan !== '' && item.tgl !== '');

  isSubmitting.value = true;
  try {
    await jalurPpdbService.updateJadwal(props.jalur.id, validJadwal);
    displayNotification('Jadwal jalur berhasil diperbarui', 'success');
    emit('success');
    emit('close');
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan jadwal jalur', 'error');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="`Jadwal Jalur ${jalur?.name || ''}`"
    size="max-w-3xl"
    :loading="isSubmitting"
    submit-label="Simpan Jadwal"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div class="space-y-4">
      <div class="flex justify-between items-center pb-2 border-b border-gray-100">
        <label class="block text-sm font-semibold school-theme-accent">
          Daftar Kegiatan Jadwal
        </label>
        <PrimaryButtonLight type="button" @click="addJadwal" class="text-xs px-3 py-1.5 h-auto">
          + Tambah Jadwal
        </PrimaryButtonLight>
      </div>

      <div class="space-y-3 pt-2">
        <div v-if="jadwalList.length === 0" class="text-center py-6 text-sm text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          Belum ada jadwal. Silakan tambah jadwal baru.
        </div>
        <div 
          v-for="(item, index) in jadwalList" 
          :key="index" 
          class="flex items-start gap-3 w-full bg-gray-50 p-3 rounded-xl border border-gray-100"
        >
          <div class="grid grid-cols-12 gap-3 flex-grow">
            <!-- Kegiatan -->
            <div class="col-span-12 md:col-span-5">
              <InputText
                v-model="item.kegiatan"
                :id="`kegiatan-${index}`"
                label="Nama Kegiatan"
                placeholder="Contoh: Pendaftaran Online"
                required
              />
            </div>
            
            <!-- Tanggal -->
            <div class="col-span-12 md:col-span-4">
              <InputText
                v-model="item.tgl"
                :id="`tgl-${index}`"
                label="Tanggal Pelaksanaan"
                placeholder="Contoh: 12 - 15 Juni 2024"
                required
              />
            </div>
            
            <!-- Type (Warna) -->
            <div class="col-span-12 md:col-span-3">
              <div class="space-y-1.5">
                <label class="block text-sm font-medium text-gray-700">
                  Tipe Warna
                </label>
                <select
                  v-model="item.type"
                  class="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-[#455494] focus:ring-1 focus:ring-[#455494] outline-none bg-white"
                >
                  <option :value="null">Default (Biru)</option>
                  <option value="accent">Aksen (Kuning/Oren)</option>
                  <option value="muted">Muted (Abu-abu)</option>
                </select>
              </div>
            </div>
          </div>
          
          <div class="pt-6">
            <DangerButton type="button" @click="removeJadwal(index)" class="h-[42px] px-3">
              <DeleteIcon class="w-4 h-4" />
            </DangerButton>
          </div>
        </div>
      </div>
    </div>
  </BaseFormModal>

  <Notification
    :show="showNotification"
    :type="notificationType"
    :message="notificationMessage"
    @close="hideNotification"
  />
</template>
