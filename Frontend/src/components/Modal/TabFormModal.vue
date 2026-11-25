<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition ease-out duration-300 transform"
      enter-from-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
      enter-to-class="opacity-100 translate-y-0 sm:scale-100"
      leave-active-class="transition ease-in duration-200 transform"
      leave-from-class="opacity-100 translate-y-0 sm:scale-100"
      leave-to-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
    >
      <div
        v-if="show"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0"
        :class="{ 'school-dashboard-theme-scope': resolvedThemeStyle }"
        :style="resolvedThemeStyle"
      >
        <!-- Overlay Backdrop -->
        <div
          class="fixed inset-0 bg-gray-600 bg-opacity-50 backdrop-blur-sm transition-opacity"
          @click="handleClose"
        />

        <!-- Modal Panel -->
        <div
          class="relative bg-white rounded-xl shadow-2xl w-full flex flex-col overflow-hidden"
          :class="size || 'max-w-4xl'"
          :style="maxHeight ? `max-height: ${maxHeight}` : 'max-height: 90vh'"
        >
          <!-- Header -->
          <div
            class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 flex-shrink-0"
          >
            <div>
              <h3 class="text-xl font-bold text-gray-800">{{ title }}</h3>
              <p v-if="subtitle" class="text-xs text-gray-400 font-medium mt-0.5">{{ subtitle }}</p>
            </div>
            <button
              @click="handleClose"
              :disabled="loading"
              class="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
            >
              <IconX class="w-5 h-5" />
            </button>
          </div>

          <!-- Loading overlay -->
          <div
            v-if="loading && loadingOverlay"
            class="flex-1 flex items-center justify-center py-20"
          >
            <div class="flex flex-col items-center gap-3">
              <div
                class="theme-modal-spinner w-10 h-10 border-4 border-gray-200 rounded-full animate-spin"
              />
              <p class="text-sm text-gray-400 font-medium">
                {{ loadingLabel || 'Memuat data...' }}
              </p>
            </div>
          </div>

          <template v-else>
            <!-- Tab Navigation -->
            <div
              v-if="tabs && tabs.length"
              class="flex overflow-x-auto border-b border-gray-100 bg-gray-50/50 flex-shrink-0 custom-scrollbar-x"
            >
              <button
                v-for="tab in tabs"
                :key="tab.id"
                @click="$emit('tab-change', tab.id)"
                class="flex items-center gap-2 px-5 py-3 text-xs font-bold whitespace-nowrap border-b-2 transition-all"
                :class="activeTab === tab.id ? 'theme-tab-active' : 'theme-tab-inactive'"
              >
                <component v-if="tab.icon" :is="tab.icon" class="w-4 h-4" />
                {{ tab.label }}
              </button>
            </div>

            <!-- Body / Slot -->
            <div class="p-6 overflow-y-auto flex-1 custom-scrollbar">
              <slot />
            </div>

            <!-- Footer -->
            <div
              class="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 flex-shrink-0"
            >
              <button
                type="button"
                @click="handleCancel"
                :disabled="loading"
                class="px-5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 disabled:opacity-50 transition-all font-bold"
              >
                BATAL
              </button>
              <button
                v-if="submitLabel"
                type="button"
                @click="handleSubmit"
                :disabled="loading"
                class="theme-modal-submit relative px-5 py-2 text-sm font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-70 transition-all min-w-[120px] flex items-center justify-center gap-2 font-bold"
              >
                <template v-if="!loading">
                  <slot name="submit-icon">
                    <IconDeviceFloppy class="w-4 h-4" />
                  </slot>
                  {{ submitLabel.toUpperCase() }}
                </template>
                <div v-else class="flex items-center justify-center">
                  <div
                    class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"
                  />
                </div>
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { IconX, IconDeviceFloppy } from '@tabler/icons-vue';
import { useSchoolDashboardTheme } from '@/composables/useSchoolDashboardTheme';
import { computed, type StyleValue } from 'vue';

export interface TabItem {
  id: string;
  label: string;
  icon?: any;
}

const props = defineProps<{
  show: boolean;
  title: string;
  subtitle?: string;
  size?: string;
  maxHeight?: string;
  submitLabel?: string;
  loading?: boolean;
  loadingOverlay?: boolean;
  loadingLabel?: string;
  tabs?: TabItem[];
  activeTab?: string;
}>();

const injectedThemeStyle = useSchoolDashboardTheme();
const resolvedThemeStyle = computed<StyleValue | undefined>(() => injectedThemeStyle?.value);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'cancel'): void;
  (e: 'submit'): void;
  (e: 'tab-change', tabId: string): void;
}>();

const handleClose = () => {
  if (!props.loading) emit('close');
};
const handleCancel = () => {
  if (!props.loading) emit('cancel');
};
const handleSubmit = () => {
  emit('submit');
};
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}
.custom-scrollbar-x::-webkit-scrollbar {
  height: 4px;
}
.custom-scrollbar-x::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar-x::-webkit-scrollbar-thumb {
  background: #e5e7eb;
  border-radius: 4px;
}

.theme-modal-spinner {
  border-top-color: var(--school-secondary, #0f2155);
}

.theme-tab-active {
  border-color: var(--school-secondary, #0f2155);
  background: #ffffff;
  color: var(--school-secondary-ink, #0f2155);
}

.theme-tab-inactive {
  border-color: transparent;
  color: #9ca3af;
}

.theme-tab-inactive:hover {
  background: #f3f4f6;
  color: var(--school-secondary-ink, #0f2155);
}

.theme-modal-submit {
  background: var(--school-secondary, #0f2155);
  color: var(--school-on-secondary, #ffffff);
}

.theme-modal-submit:hover:not(:disabled) {
  background: var(--school-secondary-hover, #0c1a44);
}

.theme-modal-submit:focus-visible {
  --tw-ring-color: var(--school-secondary-border, #2563eb);
}
</style>
