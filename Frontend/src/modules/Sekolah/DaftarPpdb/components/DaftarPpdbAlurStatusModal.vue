<script setup lang="ts">
import { ref, watch } from 'vue';
import { ppdbService } from '@/service/sekolah/ppdb';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import LightButton from '@/components/Button/LightButton.vue';

const props = defineProps<{
  show: boolean;
  ppdbId: number | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const isLoadingData = ref(false);
const alurList = ref<any[]>([]);

const fetchAlur = async () => {
  if (!props.ppdbId) return;
  isLoadingData.value = true;
  try {
    const response = await ppdbService.getById(props.ppdbId.toString());
    alurList.value = response.data.ppdbAlur || [];
  } catch (error) {
    console.error('Gagal memuat alur:', error);
  } finally {
    isLoadingData.value = false;
  }
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await fetchAlur();
    } else {
      alurList.value = [];
    }
  },
);

const isUpdating = ref<number | null>(null);

const handleActivate = async (alurId: number) => {
  if (!props.ppdbId) return;
  isUpdating.value = alurId;
  try {
    await ppdbService.activateAlur(props.ppdbId.toString(), alurId.toString());
    await fetchAlur();
  } catch (error) {
    console.error('Gagal mengupdate status alur', error);
  } finally {
    isUpdating.value = null;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    title="Update Status Alur PPDB"
    size="max-w-xl"
    :loading="isLoadingData"
    :showSubmitButton="false"
    cancel-label="Tutup"
    @close="emit('close')"
    @cancel="emit('close')"
  >
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Memuat tahapan alur..." />
    </div>
    
    <div v-else class="space-y-4">
      <div v-if="alurList.length === 0" class="text-center py-8 text-gray-400">
        Belum ada tahapan alur untuk PPDB ini.
      </div>
      <div
        v-for="(item, index) in alurList"
        :key="item.id"
        class="relative flex items-center justify-between p-4 rounded-xl border transition-all"
        :class="{
          'bg-blue-50 border-blue-200 shadow-sm': item.status === 'active',
          'bg-gray-50 border-gray-200': item.status === 'done',
          'bg-white border-gray-200': item.status === 'process' || !item.status
        }"
      >
        <div class="flex items-center gap-4">
          <div 
            class="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-sm"
            :class="{
              'bg-blue-600': item.status === 'active',
              'bg-gray-400': item.status === 'done',
              'bg-amber-400': item.status === 'process' || !item.status
            }"
          >
            {{ index + 1 }}
          </div>
          <div>
            <h3 class="font-bold text-gray-800" :class="{'text-blue-900': item.status === 'active'}">
              {{ item.title }}
            </h3>
            <p class="text-xs text-gray-500 line-clamp-1 mt-0.5" :class="{'text-blue-700': item.status === 'active'}">
              {{ item.description }}
            </p>
            <div class="mt-1.5 flex gap-2">
              <span 
                v-if="item.status === 'active'" 
                class="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full uppercase tracking-wide"
              >
                Sedang Aktif
              </span>
              <span 
                v-else-if="item.status === 'done'" 
                class="px-2 py-0.5 bg-gray-200 text-gray-600 text-[10px] font-bold rounded-full uppercase tracking-wide"
              >
                Selesai
              </span>
              <span 
                v-else 
                class="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-full uppercase tracking-wide"
              >
                Menunggu Proses
              </span>
            </div>
          </div>
        </div>

        <div>
          <LightButton 
            v-if="item.status !== 'active'"
            @click="handleActivate(item.id)" 
            :disabled="isUpdating !== null"
            class="!w-auto !h-auto !px-3 !py-1.5"
          >
            <span v-if="isUpdating === item.id">...</span>
            <span v-else class="text-xs">Tandai Aktif</span>
          </LightButton>
        </div>
      </div>
    </div>
  </BaseFormModal>
</template>
