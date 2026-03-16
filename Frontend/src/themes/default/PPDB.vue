<script setup lang="ts">
import { ref, computed } from 'vue';
import NavbarPpdb from '@/modules/Ppdb/NavbarPpdb.vue';
import FormPendaftaran from '@/modules/Ppdb/FormPendaftaran.vue';
import CekPendaftaran from '@/modules/Ppdb/CekPendaftaran.vue';
import Timeline from '@/modules/Ppdb/Timeline.vue';

const activeTab = ref('beranda');

const activeComponent = computed(() => {
  switch (activeTab.value) {
    case 'beranda':
      return FormPendaftaran;
    case 'cek':
      return CekPendaftaran;
    case 'timeline':
      return Timeline;
    default:
      return FormPendaftaran;
  }
});

const handleTabChange = (tab: string) => {
  activeTab.value = tab;
};
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Navbar -->
    <NavbarPpdb :activeTab="activeTab" @change-tab="handleTabChange" />
    
    <!-- Main Content -->
    <main>
      <Transition name="fade" mode="out-in">
        <component :is="activeComponent" />
      </Transition>
    </main>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
