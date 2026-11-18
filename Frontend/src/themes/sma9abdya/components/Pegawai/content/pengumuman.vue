<script setup lang="ts">
import { nextTick, ref, onMounted } from 'vue';
import api from '@/service/api_pegawai';
import {
  IconSpeakerphone,
  IconCalendar,
  IconPin,
  IconChevronRight,
  IconX,
} from '@tabler/icons-vue';

const pengumumanList = ref<any[]>([]);
const isDataLoading = ref(true);

const isModalOpen = ref(false);
const selectedPengumuman = ref<any>(null);
const modalCloseButton = ref<any>(null);
const modalPanel = ref<any>(null);
let modalTrigger: any = null;

const openModal = async (item: any, event?: any) => {
  modalTrigger = event?.currentTarget || null;
  selectedPengumuman.value = item;
  isModalOpen.value = true;
  await nextTick();
  modalCloseButton.value?.focus();
};

const closeModal = () => {
  isModalOpen.value = false;
  modalTrigger?.focus();
  modalTrigger = null;
  setTimeout(() => {
    selectedPengumuman.value = null;
  }, 200);
};

const handleKeydown = (event: any) => {
  if (!isModalOpen.value) return;
  if (event.key === 'Escape') {
    closeModal();
    return;
  }
  if (event.key === 'Tab' && modalPanel.value) {
    const focusable = modalPanel.value.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first?.focus();
    }
  }
};

const fetchPengumuman = async () => {
  try {
    isDataLoading.value = true;
    const response = await api.get(`/pegawai/pengumuman?status=PUBLISHED&limit=50&page=1`);
    pengumumanList.value = response.data?.data?.list || [];
  } catch (error) {
    console.error('Error fetching pengumuman:', error);
  } finally {
    isDataLoading.value = false;
  }
};

onMounted(() => {
  fetchPengumuman();
});
</script>

<template>
  <div class="p-8 space-y-10">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="text-3xl font-bold text-sma-teks flex items-center gap-3">
          Papan Pengumuman <IconSpeakerphone class="w-8 h-8 text-sma-biru" />
        </h1>
        <p class="text-sma-teks-abu text-sm mt-1">
          Informasi dan pengumuman terbaru dari pihak sekolah
        </p>
      </div>
    </div>

    <!-- Main Content -->
    <div class="bg-white rounded-[32px] border border-gray-100 p-8 shadow-sm">
      <div v-if="isDataLoading" class="flex items-center justify-center py-20 text-sma-teks-abu">
        Memuat data...
      </div>

      <div
        v-else-if="pengumumanList.length === 0"
        class="flex flex-col items-center justify-center py-20 text-sma-teks-abu"
      >
        <IconSpeakerphone class="w-16 h-16 opacity-20 mb-4" />
        <p class="font-medium">Belum ada pengumuman terbaru.</p>
      </div>

      <div v-else class="space-y-6">
        <div
          v-for="item in pengumumanList"
          :key="item.id"
          class="group p-6 rounded-2xl border border-gray-100 hover:border-sma-biru/30 transition-all hover:bg-sma-biru/[0.01] flex flex-col sm:flex-row gap-6 items-start"
        >
          <!-- Date / Icon Badge -->
          <div
            class="shrink-0 w-16 h-16 rounded-2xl bg-sma-biru/5 text-sma-biru flex flex-col items-center justify-center border border-sma-biru/10"
          >
            <span class="text-xs font-bold">{{ new Date(item.created_at).getDate() }}</span>
            <span class="text-[10px] uppercase font-bold opacity-70">
              {{
                new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(
                  new Date(item.created_at),
                )
              }}
            </span>
          </div>

          <!-- Content -->
          <div class="flex-1 space-y-2">
            <div class="flex items-center gap-2">
              <span v-if="item.is_pinned" class="bg-red-50 text-red-500 p-1 rounded text-[10px]">
                <IconPin class="w-3 h-3" />
              </span>
              <span
                class="text-[10px] font-bold text-sma-teks-abu uppercase tracking-widest flex items-center gap-1"
              >
                <IconCalendar class="w-3.5 h-3.5" />
                {{ item.date_label || new Date(item.created_at).toLocaleDateString('id-ID') }}
              </span>
            </div>

            <h3 class="text-lg font-bold text-sma-teks group-hover:text-sma-biru transition-colors">
              {{ item.title }}
            </h3>

            <div
              class="text-sm text-sma-teks-abu line-clamp-3 prose prose-sm prose-p:my-1"
              v-html="item.content"
            ></div>
          </div>

          <!-- Action -->
          <div class="shrink-0 mt-4 sm:mt-0">
            <button
              @click="openModal(item, $event)"
              class="bg-gray-50 text-sma-biru px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-sma-biru hover:text-white transition-all flex items-center gap-2 group-hover:shadow-lg shadow-sma-biru/20"
            >
              Baca Selengkapnya
              <IconChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Read More Modal -->
    <div
      v-if="isModalOpen"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      @keydown="handleKeydown"
    >
      <div
        class="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
        @click="closeModal"
      ></div>
      <div
        ref="modalPanel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-announcement-title"
        class="relative bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <!-- Modal Header -->
        <div
          class="flex items-center justify-between p-6 sm:px-8 border-b border-gray-100 shrink-0"
        >
          <h2
            id="employee-announcement-title"
            class="text-xl sm:text-2xl font-bold text-sma-teks pr-4 leading-tight"
          >
            {{ selectedPengumuman?.title }}
          </h2>
          <button
            ref="modalCloseButton"
            type="button"
            aria-label="Tutup pengumuman"
            @click="closeModal"
            class="p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-xl transition-colors shrink-0 outline-none"
          >
            <IconX class="w-5 h-5" />
          </button>
        </div>

        <!-- Modal Body -->
        <div class="p-6 sm:px-8 overflow-y-auto no-scrollbar">
          <div class="flex items-center gap-2 mb-8">
            <span
              class="text-xs font-bold text-sma-teks-abu uppercase tracking-widest flex items-center gap-1.5 bg-gray-50 border border-gray-100 px-3.5 py-2 rounded-lg"
            >
              <IconCalendar class="w-4 h-4 text-sma-biru" />
              {{
                selectedPengumuman?.date_label ||
                new Date(selectedPengumuman?.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })
              }}
            </span>
          </div>
          <div
            class="prose prose-sm sm:prose-base max-w-none text-sma-teks prose-headings:font-bold prose-a:text-sma-biru"
            v-html="selectedPengumuman?.content"
          ></div>
        </div>

        <!-- Modal Footer -->
        <div
          class="p-6 sm:px-8 border-t border-gray-100 bg-gray-50/50 rounded-b-3xl shrink-0 flex justify-end"
        >
          <button
            @click="closeModal"
            class="px-6 py-2.5 bg-white border border-gray-200 text-sma-teks font-bold text-sm rounded-xl hover:bg-gray-100 transition-colors shadow-sm outline-none"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
