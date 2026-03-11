<script setup lang="ts">
interface Tab {
  id: number;
  name: string;
}

const props = defineProps<{
  tabs: Tab[];
  activeTabId: number | null;
}>();

const emit = defineEmits<{
  (e: 'select-tab', tabId: number): void;
}>();
</script>

<template>
  <div v-if="tabs.length > 0" class="tabs-bar">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      @click="emit('select-tab', tab.id)"
      class="tab-item"
      :class="[
        activeTabId === tab.id
          ? 'tab-item--active'
          : 'tab-item--default'
      ]"
    >
      {{ tab.name }}
    </button>
  </div>
</template>

<style scoped>
.tabs-bar {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  border-bottom: 1px solid #f1f5f9;
  background: white;
  padding: 0.75rem 2rem 0;
  position: sticky;
  top: 4.5rem;
  z-index: 25;
  font-family: 'DM Sans', sans-serif;
}

.tab-item {
  padding: 0.625rem 1.25rem;
  font-size: 0.8125rem;
  font-weight: 600;
  border-radius: 0.625rem 0.625rem 0 0;
  transition: all 0.2s ease;
  position: relative;
  cursor: pointer;
  border: none;
  background: transparent;
}

.tab-item--default {
  color: #9ca3af;
}
.tab-item--default:hover {
  color: #4b5563;
  background: #f8faff;
}

.tab-item--active {
  color: #2563eb;
  font-weight: 700;
  background: #eff6ff;
}
.tab-item--active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background: #2563eb;
  border-radius: 1px 1px 0 0;
}
</style>
