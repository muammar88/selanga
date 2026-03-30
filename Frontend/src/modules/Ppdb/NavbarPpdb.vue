<script setup lang="ts">
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

const sekolahStore = useSekolahStore();

const props = defineProps<{
  activeTab: string;
}>();

const emit = defineEmits<{
  (e: 'change-tab', tab: string): void;
}>();

const tabs = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'cek', label: 'Cek Pendaftaran' },
  { id: 'timeline', label: 'Timeline' },
];
</script>

<template>
  <nav class="bg-white shadow">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between items-center h-16 relative">
        <!-- Logo -->
        <div class="flex-shrink-0 flex items-center">
          <img
            :src="API_URL + `/public/sekolah/icon/${sekolahStore.pageMeta?.icon}`"
            :alt="sekolahStore.pageMeta?.title"
            class="h-8 w-auto object-contain"
          />
        </div>

        <!-- Centered Tabs (Desktop) -->
        <div class="hidden sm:flex sm:space-x-8 absolute left-1/2 transform -translate-x-1/2">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            @click="emit('change-tab', tab.id)"
            :class="[
              activeTab === tab.id
                ? 'border-blue-500 text-gray-900'
                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700',
              'whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ease-in-out',
            ]"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Mobile menu button Placeholder (Optional) -->
        <div class="flex items-center sm:hidden">
          <button
            type="button"
            class="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
            aria-expanded="false"
          >
            <span class="sr-only">Open main menu</span>
            <svg
              class="block h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Menu (Simplistic static display for now, can be wired up later) -->
    <div class="sm:hidden block">
      <div class="pt-2 pb-3 space-y-1 flex flex-row overflow-x-auto px-2">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="emit('change-tab', tab.id)"
          :class="[
            activeTab === tab.id
              ? 'bg-blue-50 border-blue-500 text-blue-700'
              : 'border-transparent text-gray-600 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-800',
            'block pl-3 pr-4 py-2 border-l-4 text-base font-medium whitespace-nowrap',
          ]"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>
  </nav>
</template>
