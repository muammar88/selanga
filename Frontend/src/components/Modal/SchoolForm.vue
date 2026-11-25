<script setup lang="ts">
import BaseFormModal from '@/components/Modal/Form.vue';
import { useSchoolDashboardTheme } from '@/composables/useSchoolDashboardTheme';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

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
}>();

const dashboardTheme = useSchoolDashboardTheme();
const themeStyle = computed(() => dashboardTheme?.value);
</script>

<template>
  <BaseFormModal v-bind="{ ...$attrs, ...props }" :theme-style="themeStyle">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </BaseFormModal>
</template>
