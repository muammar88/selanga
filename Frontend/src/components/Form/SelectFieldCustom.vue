<template>
  <div class="relative" ref="dropdownRef">
    <label v-if="label_status" class="block text-sm font-medium text-gray-700 mb-2">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>

    <!-- Dropdown input -->
    <div
      @click="!disabled && toggleDropdown()"
      class="w-full border rounded-lg px-4 py-2 flex justify-between items-center min-h-[42px] transition-all duration-200"
      :class="[
        error ? 'border-red-500' : 'border-gray-300 focus:ring-2 focus:ring-seulanga-primary',
        disabled
          ? 'bg-gray-200 text-gray-500 cursor-not-allowed opacity-80'
          : 'bg-white cursor-pointer',
      ]"
      style="overflow-x: hidden"
    >
      <!-- ini biar teks wrap ke bawah -->
      <span class="text-gray-700 break-words whitespace-normal">
        {{ selectedOption?.name || placeholder }}
      </span>

      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        class="w-5 h-5 text-gray-500 ml-2 flex-shrink-0"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
      </svg>
    </div>

    <!-- Dropdown list -->
    <Teleport to="body">
      <div
        v-if="isOpen"
        :style="dropdownStyle"
        class="dropdown-menu-teleport bg-white border border-gray-200 rounded-lg shadow-2xl max-h-48 overflow-y-auto overflow-x-hidden max-w-full"
      >
        <div
          v-for="option in options"
          :key="option.id"
          @click="selectOption(option)"
          class="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer whitespace-normal break-words transition-colors"
        >
          {{ option.name }}
        </div>
      </div>
    </Teleport>

    <p v-if="error" class="text-red-500 text-sm mt-1">{{ error }}</p>
    <p v-if="note" class="text-xs text-gray-600 mt-2">{{ note }}</p>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps({
  modelValue: [String, Number],
  label: String,
  options: { type: Array, required: true },
  placeholder: { type: String, default: 'Pilih salah satu' },
  error: String,
  note: String,
  label_status: { type: Boolean, default: true },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);
const isOpen = ref(false);
const dropdownRef = ref(null);
const dropdownStyle = ref({});

const selectedOption = computed(() =>
  props.options.find((opt) => String(opt.id) === String(props.modelValue)),
);

const updatePosition = () => {
  if (dropdownRef.value) {
    const rect = dropdownRef.value.getBoundingClientRect();
    dropdownStyle.value = {
      position: 'fixed',
      top: `${rect.bottom + 4}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      zIndex: 99999,
    };
  }
};

const toggleDropdown = async () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    await nextTick();
    updatePosition();
  }
};

const selectOption = (option) => {
  emit('update:modelValue', option.id);
  isOpen.value = false;
};

// Tutup dropdown kalau klik di luar
const handleClickOutside = (e) => {
  if (!isOpen.value) return;

  if (dropdownRef.value && dropdownRef.value.contains(e.target)) return;

  const teleportMenu = document.querySelector('.dropdown-menu-teleport');
  if (teleportMenu && teleportMenu.contains(e.target)) return;

  isOpen.value = false;
};

// Tutup dropdown kalau di scroll agar tidak "ngambang" karena position fixed
const handleScroll = (e) => {
  if (isOpen.value) {
    if (e.target.classList && e.target.classList.contains('dropdown-menu-teleport')) return;
    isOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  window.addEventListener('scroll', handleScroll, true);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('scroll', handleScroll, true);
});
</script>

<style scoped>
/* ilangin semua kemungkinan scroll aneh */
div::-webkit-scrollbar {
  width: 6px;
  height: 0px; /* no horizontal scrollbar */
}
div::-webkit-scrollbar-thumb {
  background-color: #d1d5db; /* gray-300 */
  border-radius: 10px;
}
</style>
