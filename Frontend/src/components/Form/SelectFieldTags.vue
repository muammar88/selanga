<template>
  <div class="relative" ref="dropdownRef">
    <label v-if="label_status" class="block text-sm font-medium text-gray-700 mb-2">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>

    <!-- Selected Tags Display & Input -->
    <div
      @click="!disabled && focusSearch()"
      class="w-full border-2 border-gray-300 rounded-md px-3 py-1.5 flex flex-wrap gap-2 items-center min-h-[42px] transition-all duration-200 bg-white cursor-text focus-within:border-seulanga-primary focus-within:ring-0"
      :class="[
        error ? 'border-red-500' : '',
        disabled ? 'bg-gray-200 opacity-80 cursor-not-allowed' : '',
      ]"
    >
      <!-- Tags -->
      <div
        v-for="(tagVal, index) in modelValue"
        :key="index"
        class="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-md text-xs font-bold border border-blue-100 group animate-fadeIn"
      >
        <span>{{ getTagName(tagVal) }}</span>
        <button
          type="button"
          @click.stop="removeTag(index)"
          class="hover:text-red-500 transition-colors"
          :disabled="disabled"
        >
          <IconX class="w-4 h-4" />
        </button>
      </div>

      <!-- Ghost Input for searching/adding -->
      <input
        v-if="!disabled"
        ref="searchInputRef"
        type="text"
        v-model="searchQuery"
        :placeholder="modelValue.length === 0 ? placeholder : ''"
        class="flex-1 min-w-[120px] outline-none focus:outline-none border-none focus:border-none ring-0 focus:ring-0 text-sm py-1 bg-transparent"
        @keydown.enter.prevent="handleEnter"
        @keydown.delete="handleBackspace"
        @focus="openDropdown"
      />
    </div>

    <!-- Dropdown list -->
    <Teleport to="body" v-if="isOpen && filteredOptions.length > 0">
      <div
        ref="teleportMenuRef"
        :style="dropdownStyle"
        class="dropdown-menu-teleport bg-white border-2 border-gray-800 rounded-md shadow-2xl overflow-hidden max-w-full flex flex-col z-[99999]"
      >
        <div class="max-h-48 overflow-y-auto">
          <div
            v-for="option in filteredOptions"
            :key="option.value"
            @click="selectOption(option)"
            class="px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer transition-colors flex justify-between items-center border-b border-gray-100 last:border-none"
          >
            <span>{{ option.name }}</span>
            <span v-if="isAlreadySelected(option.value)" class="text-blue-500 text-xs">
              <IconCheck class="w-4 h-4" />
            </span>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Hint for adding new tag -->
    <div v-if="searchQuery && !exactMatchExists" class="mt-1 text-[10px] text-gray-400">
      Tekan <span class="font-bold text-gray-600">Enter</span> untuk menambahkan tag baru "<span
        class="text-blue-500"
        >{{ searchQuery }}</span
      >"
    </div>

    <p v-if="error" class="text-red-500 text-sm mt-1">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { IconX, IconCheck } from '@tabler/icons-vue';

const props = defineProps({
  modelValue: { type: Array, default: () => [] }, // Array of (number | string)
  label: String,
  options: { type: Array, required: true }, // Array of { id, name }
  placeholder: { type: String, default: 'Cari atau ketik tag baru...' },
  error: String,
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
  if (!searchQuery.value) return props.options.filter((opt) => !isAlreadySelected(opt.value));
  const query = searchQuery.value.toLowerCase();
  return props.options.filter(
    (opt) => opt.name.toLowerCase().includes(query) && !isAlreadySelected(opt.value),
  );
});

const exactMatchExists = computed(() => {
  if (!searchQuery.value) return true;
  const query = searchQuery.value.toLowerCase();
  return props.options.some((opt) => opt.name.toLowerCase() === query);
});

const getTagName = (val) => {
  if (typeof val === 'number') {
    const opt = props.options.find((o) => o.value === val);
    return opt ? opt.name : `ID: ${val}`;
  }
  return val; // It's a new string tag
};

const isAlreadySelected = (val) => props.modelValue.includes(val);

const focusSearch = () => {
  if (searchInputRef.value) searchInputRef.value.focus();
};

const openDropdown = () => {
  isOpen.value = true;
  updatePosition();
};

const updatePosition = () => {
  if (dropdownRef.value) {
    const rect = dropdownRef.value.getBoundingClientRect();
    const dropdownHeight = 200; // Estimasi max-height (max-h-48 ~ 192px + padding/border)
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    let topPosition;
    let transformOrigin = 'top';

    if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
      // Tidak muat di bawah, tapi lebih luas di atas
      topPosition = `${rect.top - 4}px`;
      transformOrigin = 'bottom';
    } else {
      // Muat di bawah atau terpaksa di bawah
      topPosition = `${rect.bottom + 4}px`;
      transformOrigin = 'top';
    }

    dropdownStyle.value = {
      position: 'fixed',
      top: topPosition,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      transform: transformOrigin === 'bottom' ? 'translateY(-100%)' : 'none',
    };
  }
};

const selectOption = (option) => {
  const newValue = [...props.modelValue, option.value];
  emit('update:modelValue', newValue);
  searchQuery.value = '';
  focusSearch();
};

const handleEnter = () => {
  const query = searchQuery.value.trim();
  if (!query) return;

  // Check if query matches an existing option name
  const existing = props.options.find((o) => o.name.toLowerCase() === query.toLowerCase());

  if (existing) {
    if (!isAlreadySelected(existing.value)) {
      selectOption(existing);
    }
  } else {
    // Add as a new string tag if not already in modelValue
    if (!props.modelValue.includes(query)) {
      const newValue = [...props.modelValue, query];
      emit('update:modelValue', newValue);
    }
  }
  searchQuery.value = '';
};

const handleBackspace = () => {
  if (!searchQuery.value && props.modelValue.length > 0) {
    removeTag(props.modelValue.length - 1);
  }
};

const removeTag = (index) => {
  const newValue = [...props.modelValue];
  newValue.splice(index, 1);
  emit('update:modelValue', newValue);
};

const handleClickOutside = (e) => {
  if (!isOpen.value) return;
  if (dropdownRef.value && dropdownRef.value.contains(e.target)) return;
  if (teleportMenuRef.value && teleportMenuRef.value.contains(e.target)) return;
  isOpen.value = false;
};

const handleScroll = () => {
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
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(2px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.animate-fadeIn {
  animation: fadeIn 0.2s ease-out;
}
</style>
