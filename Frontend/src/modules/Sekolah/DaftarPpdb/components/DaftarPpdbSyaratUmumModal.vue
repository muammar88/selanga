<script setup lang="ts">
import { ref, watch } from 'vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import InputText from '@/components/Form/InputText.vue';
import PrimaryButtonLight from '@/components/Button/PrimaryButtonLight.vue';
import DangerButton from '@/components/Button/DangerButton.vue';
import { useNotification } from '@/composables/useNotification';
import Notification from '@/components/Modal/Notification.vue';
import { ppdbService } from '@/service/sekolah/ppdb';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import DeleteIcon from '@/components/Icons/DeleteIcon.vue';

const { displayNotification, showNotification, notificationType, notificationMessage, hideNotification } = useNotification();

const props = defineProps<{
  show: boolean;
  ppdbId: number | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'success'): void;
}>();

const isSubmitting = ref(false);
const isLoadingData = ref(false);

const descriptions = ref<{ value: string }[]>([]);

const fetchData = async () => {
  if (!props.ppdbId) return;
  isLoadingData.value = true;
  try {
    const response = await ppdbService.getById(props.ppdbId.toString());
    const existingData = response.data.ppdbSyaratUmum || [];
    
    if (existingData.length > 0) {
      descriptions.value = existingData.map((item: any) => ({ value: item.description }));
    } else {
      descriptions.value = [{ value: '' }];
    }
  } catch (error) {
    console.error('Gagal mengambil data syarat umum', error);
    displayNotification('Gagal mengambil data syarat umum', 'error');
  } finally {
    isLoadingData.value = false;
  }
};

watch(
  () => props.show,
  (isShow) => {
    if (isShow) {
      descriptions.value = [];
      fetchData();
    } else {
      descriptions.value = [];
    }
  }
);

const addSyarat = () => {
  descriptions.value.push({ value: '' });
};

const removeSyarat = (index: number) => {
  descriptions.value.splice(index, 1);
};

const handleSubmit = async () => {
  if (!props.ppdbId) return;

  const validDescriptions = descriptions.value
    .map(item => item.value.trim())
    .filter(val => val !== '');

  isSubmitting.value = true;
  try {
    await ppdbService.updateSyaratUmum(props.ppdbId.toString(), validDescriptions);
    displayNotification('Syarat Umum berhasil diperbarui', 'success');
    emit('success');
    emit('close');
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan Syarat Umum', 'error');
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    title="Syarat Umum PPDB"
    size="max-w-xl"
    :loading="isSubmitting || isLoadingData"
    submit-label="Simpan Syarat Umum"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>
    <div v-else class="space-y-4">
      <div class="flex justify-between items-center pb-2 border-b border-gray-100">
        <label class="block text-sm font-semibold school-theme-accent">
          Daftar Persyaratan
        </label>
        <PrimaryButtonLight type="button" @click="addSyarat" class="text-xs px-3 py-1.5 h-auto">
          + Tambah Syarat
        </PrimaryButtonLight>
      </div>

      <div class="space-y-3 pt-2">
        <div v-if="descriptions.length === 0" class="text-center py-6 text-sm text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          Belum ada syarat umum. Silakan tambah syarat baru.
        </div>
        <div 
          v-for="(item, index) in descriptions" 
          :key="index" 
          class="flex items-center gap-3 w-full"
        >
          <div class="flex-grow">
            <InputText
              v-model="item.value"
              :id="`syarat-${index}`"
              :label_status="false"
              placeholder="Contoh: Fotokopi Kartu Keluarga"
              required
            />
          </div>
          <div>
            <DangerButton type="button" @click="removeSyarat(index)" class="h-[42px] px-3">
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
