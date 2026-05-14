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
        ref="teleportMenuRef"
        :style="dropdownStyle"
        class="dropdown-menu-teleport bg-white border border-gray-200 rounded-lg shadow-2xl overflow-hidden max-w-full flex flex-col"
      >
        <!-- Search Input -->
        <div class="p-2 border-b border-gray-100 bg-gray-50/50">
          <div class="relative">
            <input
              type="text"
              v-model="searchQuery"
              placeholder="Cari..."
              class="w-full pl-8 pr-4 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              @click.stop
              ref="searchInputRef"
            />
            <svg
              class="absolute left-2.5 top-2 w-4 h-4 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        <div class="max-h-48 overflow-y-auto overflow-x-hidden">
          <div
            v-for="option in filteredOptions"
            :key="option.id"
            @click="selectOption(option)"
            class="px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer whitespace-normal break-words transition-colors"
          >
            {{ option.name }}
          </div>
          <div
            v-if="filteredOptions.length === 0"
            class="px-4 py-8 text-center text-gray-400 text-xs"
          >
            Tidak ada hasil ditemukan
          </div>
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
const searchInputRef = ref(null);
const teleportMenuRef = ref(null);
const dropdownStyle = ref({});
const searchQuery = ref('');

const filteredOptions = computed(() => {
  if (!searchQuery.value) return props.options;
  const query = searchQuery.value.toLowerCase();
  return props.options.filter((opt) => opt.name.toLowerCase().includes(query));
});

const selectedOption = computed(() =>
  props.options.find((opt) => String(opt.id) === String(props.modelValue)),
);

const updatePosition = () => {
  if (dropdownRef.value) {
    const rect = dropdownRef.value.getBoundingClientRect();
    const dropdownHeight = 240; // max-height 48 (192px) + search (approx 48px)
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    let topPosition;
    let transformOrigin = 'top';

    if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
      topPosition = `${rect.top - 4}px`;
      transformOrigin = 'bottom';
    } else {
      topPosition = `${rect.bottom + 4}px`;
      transformOrigin = 'top';
    }

    dropdownStyle.value = {
      position: 'fixed',
      top: topPosition,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      zIndex: 99999,
      transform: transformOrigin === 'bottom' ? 'translateY(-100%)' : 'none',
    };
  }
};

const toggleDropdown = async () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    searchQuery.value = '';
    await nextTick();
    updatePosition();
    if (searchInputRef.value) {
      searchInputRef.value.focus();
    }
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
  if (teleportMenuRef.value && teleportMenuRef.value.contains(e.target)) return;
  isOpen.value = false;
};

const handleScroll = (e) => {
  if (isOpen.value) {
    updatePosition();
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  window.addEventListener('scroll', handleScroll, true);
  window.addEventListener('resize', updatePosition);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('scroll', handleScroll, true);
  window.removeEventListener('resize', updatePosition);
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
