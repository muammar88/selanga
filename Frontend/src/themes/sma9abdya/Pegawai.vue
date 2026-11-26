<script setup lang="ts">
import { ref } from 'vue';
import EmployeeAttendanceWorkspace from '@/components/Pegawai/EmployeeAttendanceWorkspace.vue';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

const sekolahStore = useSekolahStore();
const logoFailed = ref(false);
</script>

<template>
  <div class="sma-theme employee-attendance-theme">
    <header class="employee-attendance-header">
      <div class="theme-container">
        <router-link to="/" class="employee-attendance-brand">
          <span>
            <img
              v-if="sekolahStore.pageMeta.logo && !logoFailed"
              :src="`${API_URL}/public/sekolah/logo/${sekolahStore.pageMeta.logo}`"
              :alt="`Logo ${sekolahStore.pageMeta.title}`"
              @error="logoFailed = true"
            />
            <b v-else>{{ sekolahStore.pageMeta.title?.charAt(0) || 'S' }}</b>
          </span>
          <div>
            <strong>{{ sekolahStore.pageMeta.title || 'Sekolah' }}</strong>
            <small>{{ sekolahStore.pageMeta.tagline || 'Absensi pegawai sekolah' }}</small>
          </div>
        </router-link>
        <router-link to="/" class="employee-attendance-home">Kembali ke beranda</router-link>
      </div>
    </header>

    <main class="employee-attendance-page">
      <div class="theme-container">
        <EmployeeAttendanceWorkspace />
      </div>
    </main>
  </div>
</template>

<style scoped>
.employee-attendance-theme {
  --default-primary: #0d4f82;
  --default-accent: #ef8d21;
  --default-surface: #ffffff;
  --default-canvas: #f3f7fb;
  --default-line: #dce8f2;
  --default-text: #111e2b;
  --default-muted: #62758a;
  --default-primary-soft: #e9f3fb;
  --default-danger: #a52f2f;
  --default-radius: 20px;
  min-height: 100vh;
  background:
    radial-gradient(circle at 88% 8%, rgba(43, 159, 212, 0.12), transparent 28rem),
    #f3f7fb;
}

.employee-attendance-header {
  position: sticky;
  z-index: 40;
  top: 0;
  border-bottom: 1px solid #dce8f2;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
}

.employee-attendance-header .theme-container {
  display: flex;
  min-height: 76px;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.employee-attendance-brand {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
  color: #0d4f82;
  text-decoration: none;
}

.employee-attendance-brand > span {
  display: grid;
  width: 46px;
  height: 46px;
  flex: 0 0 46px;
  place-items: center;
  overflow: hidden;
  border: 1px solid #dce8f2;
  border-radius: 14px;
  background: #fff;
  font-weight: 800;
}

.employee-attendance-brand img {
  width: 100%;
  height: 100%;
  padding: 5px;
  object-fit: contain;
}

.employee-attendance-brand > div {
  display: grid;
  min-width: 0;
}

.employee-attendance-brand strong {
  overflow: hidden;
  font-size: 0.9rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.employee-attendance-brand small {
  overflow: hidden;
  color: #62758a;
  font-size: 0.68rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.employee-attendance-home {
  color: #0d4f82;
  font-size: 0.78rem;
  font-weight: 700;
  text-decoration: none;
}

.employee-attendance-page {
  padding: 38px 0 64px;
}

@media (max-width: 560px) {
  .employee-attendance-brand small,
  .employee-attendance-home {
    display: none;
  }

  .employee-attendance-header .theme-container {
    min-height: 68px;
  }

  .employee-attendance-page {
    padding: 24px 0 44px;
  }
}
</style>
