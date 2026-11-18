<template>
  <div class="sma-theme flex min-h-[70vh] items-center justify-center bg-white px-4 py-16">
    <div class="theme-empty w-full max-w-2xl" role="alert">
      <i class="ti ti-cloud-off mb-4 text-5xl text-sma-teks-abu" aria-hidden="true"></i>
      <h1 class="text-xl font-bold text-sma-teks">{{ title }}</h1>
      <p class="mx-auto mt-2 max-w-md text-sm leading-6 text-sma-teks-abu">{{ message }}</p>
      <div class="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" class="theme-button-primary" @click="reloadPage">Muat Ulang</button>
        <router-link to="/" class="theme-button-secondary">Kembali ke Beranda</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    default: 'Halaman belum dapat dimuat',
  },
  message: {
    type: String,
    default: 'Data sekolah belum tersedia. Periksa koneksi Anda lalu coba kembali.',
  },
});

const reloadPage = () => window.location.reload();
</script>
