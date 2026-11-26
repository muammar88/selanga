<script setup lang="ts">
import { computed } from 'vue';
import EmployeeAttendanceWorkspace from '@/components/Pegawai/EmployeeAttendanceWorkspace.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import { useDefaultLandingData } from './useDefaultLandingData';

const { data: landing } = useDefaultLandingData();
const sekolah = computed(() => landing.value?.sekolah);
const ppdbActive = computed(() => Boolean(landing.value?.ppdb?.active));
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />
    <main class="employee-attendance-page">
      <div class="default-shell">
        <EmployeeAttendanceWorkspace />
      </div>
    </main>
    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.employee-attendance-page {
  min-height: 62vh;
  padding: 42px 0 72px;
  background:
    linear-gradient(130deg, rgba(154, 79, 50, 0.05), transparent 38%),
    var(--default-canvas);
}

@media (max-width: 720px) {
  .employee-attendance-page {
    padding: 28px 0 52px;
  }
}
</style>
