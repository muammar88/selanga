<script setup lang="ts">
import { ref } from 'vue';
import InputText from '@/components/Form/InputText.vue';
import Button from '@/components/Button/BaseButton.vue';

const searchQuery = ref('');

const onSearch = () => {
    console.log("Mencari pendaftaran:", searchQuery.value);
}
</script>

<template>
  <div class="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8 text-center border mt-8 rounded-lg bg-white shadow-sm">
      <div class="mb-8">
        <svg class="mx-auto h-24 w-24 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <h2 class="mt-4 text-2xl font-bold text-gray-900 tracking-tight">Cek Status Pendaftaran</h2>
        <p class="mt-2 text-sm text-gray-500">Masukkan Nomor Pendaftaran atau NISN untuk melihat status terkini.</p>
      </div>
      
      <div class="max-w-md mx-auto flex gap-3 items-start">
          <InputText id="search" v-model="searchQuery" placeholder="Contoh: PMB20250004" class="w-full flex-grow" />
          <Button @click="onSearch" variant="primary" class="shrink-0 h-[42px] mt-6">Cek Status</Button>
      </div>
  </div>
</template>
