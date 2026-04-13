<template>
  <div>
    <label
      v-if="label_status == true"
      :for="id"
      class="block text-sm font-medium text-gray-700 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </label>
    <select
      :id="id"
      v-model="model"
      :disabled="disabled"
      @change="handleChange"
      :class="[
        'w-full min-w-0 truncate text-sm text-gray-700 px-3 py-2 border rounded-md transition-all duration-200',
        error
          ? 'border-red-500 focus:ring-2 focus:ring-red-400 focus:border-red-400'
          : 'border-gray-300 focus:ring-2 focus:ring-seulanga-primary focus:border-seulanga-primary',
        disabled ? 'bg-gray-200 text-gray-500 cursor-not-allowed opacity-80' : 'bg-white',
      ]"
    >
      <option value="" disabled hidden>{{ placeholder }}</option>
      <option v-for="option in options" :key="option.id" :value="option.id" class="text-gray-700">
        {{ option.name }}
      </option>
    </select>
    <p v-if="error" class="text-red-500 text-sm mt-1">{{ error }}</p>
    <p v-if="note" class="text-xs text-gray-600 mt-2">{{ note }}</p>
  </div>
</template>

<script setup>
const props = defineProps({
  modelValue: [String, Number],
  label: String,
  id: String,
  placeholder: {
    type: String,
    default: 'Pilih salah satu',
  },
  error: String,
  options: {
    type: Array,
    required: true,
  },
  note: String,
  label_status: { type: Boolean, default: true },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);
const model = defineModel();

const handleChange = (event) => {
  const val = event.target.value;

  const firstOptionId = props.options?.[0]?.id;
  const isNumber = typeof firstOptionId === 'number';

  const finalValue = isNumber && val !== '' ? Number(val) : val;

  model.value = finalValue;
  emit('update:modelValue', finalValue);
};
</script>
