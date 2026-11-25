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
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0 font-satoshi"
        :class="{ 'school-dashboard-theme-scope': resolvedThemeStyle }"
        :style="resolvedThemeStyle"
        :data-school-theme="resolvedThemeStyle ? 'dashboard' : undefined"
      >
        <!-- Overlay Backdrop -->
        <div
          class="fixed inset-0 bg-gray-600 bg-opacity-50 backdrop-blur-sm transition-opacity"
          @click="handleClose"
        ></div>
        <!-- Modal Content -->
        <div
          ref="dialogRoot"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
          class="relative bg-white rounded-xl shadow-2xl w-full flex flex-col overflow-hidden"
          :class="size || 'max-w-2xl'"
          @keydown="handleKeydown"
        >
          <!-- Header -->
          <div
            class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50"
          >
            <h3 :id="titleId" class="text-xl font-bold text-gray-800">
              {{ title }}
            </h3>
            <button
              type="button"
              @click="handleClose"
              :disabled="loading"
              aria-label="Tutup modal"
              class="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
            >
              <IconX class="w-6 h-6" />
            </button>
          </div>

          <!-- Body Form -->
          <div class="relative z-10 p-6 overflow-y-auto custom-scrollbar flex-1 max-h-[70vh]">
            <form @submit.prevent="handleSubmit" :id="formId" class="space-y-1">
              <slot></slot>
            </form>
          </div>

          <!-- Footer -->
          <div
            v-if="!hideFooter"
            class="relative z-0 px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3"
          >
            <button
              v-if="!hideCancel"
              type="button"
              @click="handleCancel"
              :disabled="loading"
              class="px-5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 disabled:opacity-50 transition-all font-bold"
            >
              {{ cancelLabel ? cancelLabel.toUpperCase() : 'BATAL' }}
            </button>
            <button
              v-if="submitLabel"
              type="submit"
              :form="formId"
              :disabled="loading"
              class="relative px-5 py-2 text-sm font-medium text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-70 transition-all min-w-[120px] flex items-center justify-center gap-2 font-bold"
              :class="[
                submitVariant === 'danger'
                  ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
                  : submitVariant === 'pegawai'
                    ? 'bg-[#0d4f82] hover:bg-[#0b426e] focus:ring-[#0d4f82]'
                    : 'bg-seulanga-primary hover:bg-seulanga-primary/80 focus:ring-seulanga-primary',
                resolvedThemeStyle ? 'themed-modal-submit' : '',
              ]"
            >
              <template v-if="!loading">
                <slot name="submit-icon">
                  <IconPlus class="w-4 h-4" />
                </slot>
                {{ submitLabel.toUpperCase() }}
              </template>
              <div v-else class="flex items-center justify-center">
                <div
                  class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"
                ></div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch, type StyleValue } from 'vue';
import { IconX, IconPlus } from '@tabler/icons-vue';
import { useSchoolDashboardTheme } from '@/composables/useSchoolDashboardTheme';

const props = defineProps<{
  show: boolean;
  title: string;
  size?: string;
  submitLabel?: string;
  submitVariant?: 'primary' | 'danger' | 'pegawai';
  cancelLabel?: string;
  hideCancel?: boolean;
  hideFooter?: boolean;
  loading?: boolean;
  id?: string;
  themeStyle?: StyleValue;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'cancel'): void;
  (e: 'submit'): void;
}>();

const formId = computed(() => props.id || 'base-modal-form');
const titleId = computed(() => `${formId.value}-title`);
const dialogRoot = ref<HTMLElement | null>(null);
const injectedThemeStyle = useSchoolDashboardTheme();
const resolvedThemeStyle = computed<StyleValue | undefined>(
  () => props.themeStyle ?? injectedThemeStyle?.value,
);
let previouslyFocusedElement: HTMLElement | null = null;

watch(
  () => props.show,
  async (show) => {
    if (show) {
      previouslyFocusedElement =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      await nextTick();
      dialogRoot.value?.focus();
      return;
    }

    previouslyFocusedElement?.focus();
    previouslyFocusedElement = null;
  },
  { immediate: true },
);

const handleClose = () => {
  if (!props.loading) {
    emit('close');
  }
};

const handleCancel = () => {
  if (!props.loading) {
    emit('cancel');
  }
};

const handleSubmit = () => {
  emit('submit');
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    handleClose();
    return;
  }

  if (event.key !== 'Tab' || !dialogRoot.value) {
    return;
  }

  const focusableElements = Array.from(
    dialogRoot.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  );

  if (focusableElements.length === 0) {
    event.preventDefault();
    dialogRoot.value.focus();
    return;
  }

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  const activeElement = document.activeElement;

  if (event.shiftKey && (activeElement === firstElement || activeElement === dialogRoot.value)) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
};
</script>

<style scoped>
/* Custom Scrollbar for form body */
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

.themed-modal-submit {
  background-color: var(--school-secondary);
  color: var(--school-on-secondary);
}

.themed-modal-submit:hover:not(:disabled) {
  background-color: var(--school-secondary-hover);
}

.themed-modal-submit:focus-visible {
  --tw-ring-color: var(--school-secondary-border);
}
</style>
