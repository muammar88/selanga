<template>
  <div class="stats-bar bg-sma-biru-tua p-0">
    <div class="stats-inner max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-4 p-0 md:p-0">
      <div
        class="stat-item group p-5 md:p-[22px_0] text-center border-r border-white/12 border-b md:border-b-0 flex flex-col items-center gap-1.5 md:gap-0 relative overflow-hidden"
      >
        <div class="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-sma-aksen to-sma-aksen-muda opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"></div>
        <span class="stat-ikon-mobile block md:hidden text-[22px] leading-none">🎒</span>
        <div
          class="stat-angka font-poppins text-[26px] md:text-[32px] font-bold text-sma-aksen-muda leading-none md:leading-normal"
        >
          {{ data.total_siswa }}
        </div>
        <div
          class="stat-label text-[10px] md:text-xs text-white/70 mt-1 font-medium uppercase tracking-[.3px] md:tracking-[.5px]"
        >
          Total Siswa
        </div>
      </div>
      <div
        class="stat-item group p-5 md:p-[22px_0] text-center border-r-0 md:border-r border-white/12 border-b md:border-b-0 flex flex-col items-center gap-1.5 md:gap-0 relative overflow-hidden"
      >
        <div class="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-sma-aksen to-sma-aksen-muda opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"></div>
        <span class="stat-ikon-mobile block md:hidden text-[22px] leading-none">👨‍🏫</span>
        <div
          class="stat-angka font-poppins text-[26px] md:text-[32px] font-bold text-sma-aksen-muda leading-none md:leading-normal"
        >
          {{ data.total_pegawai }}
        </div>
        <div
          class="stat-label text-[10px] md:text-xs text-white/70 mt-1 font-medium uppercase tracking-[.3px] md:tracking-[.5px]"
        >
          Tenaga Pendidik
        </div>
      </div>
      <div
        class="stat-item group p-5 md:p-[22px_0] text-center border-r border-white/12 border-b-0 flex flex-col items-center gap-1.5 md:gap-0 relative overflow-hidden"
      >
        <div class="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-sma-aksen to-sma-aksen-muda opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"></div>
        <span class="stat-ikon-mobile block md:hidden text-[22px] leading-none">🏅</span>
        <div
          class="stat-angka font-poppins text-[26px] md:text-[32px] font-bold text-sma-aksen-muda leading-none md:leading-normal"
        >
          {{ data.total_prestasi }}
        </div>
        <div
          class="stat-label text-[10px] md:text-xs text-white/70 mt-1 font-medium uppercase tracking-[.3px] md:tracking-[.5px]"
        >
          Prestasi Tahun Ini
        </div>
      </div>
      <div
        class="stat-item group p-5 md:p-[22px_0] text-center border-r-0 border-b-0 flex flex-col items-center gap-1.5 md:gap-0 relative overflow-hidden"
      >
        <div class="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-sma-aksen to-sma-aksen-muda opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"></div>
        <span class="stat-ikon-mobile block md:hidden text-[22px] leading-none">⭐</span>
        <div
          class="stat-angka font-poppins text-[26px] md:text-[32px] font-bold text-sma-aksen-muda leading-none md:leading-normal"
        >
          {{ data.total_ekstrakurikuler }}
        </div>
        <div
          class="stat-label text-[10px] md:text-xs text-white/70 mt-1 font-medium uppercase tracking-[.3px] md:tracking-[.5px]"
        >
          Ekstrakurikuler
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  data: {
    type: Object,
    required: true,
  },
});
</script>


