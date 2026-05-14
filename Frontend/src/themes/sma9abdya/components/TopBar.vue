<template>
  <div class="topbar hidden md:block bg-sma-biru-tua text-white/80 text-[12.5px] py-[7px]">
    <div class="inner max-w-[1200px] mx-auto px-6 flex justify-between items-center">
      <span>
        <template v-if="sekolah?.meta?.contact?.address || sekolah?.alamat">
          📍 {{ sekolah?.meta?.contact?.address || sekolah?.alamat
          }}{{
            sekolah?.kabupaten_kota && !sekolah?.meta?.contact?.address
              ? ', ' + sekolah.kabupaten_kota
              : ''
          }}
        </template>
        <template v-if="sekolah?.meta?.contact?.email">
          &nbsp;|&nbsp; ✉ {{ sekolah.meta.contact.email }}
        </template>
        <template v-if="sekolah?.meta?.contact?.phone">
          &nbsp;|&nbsp; ☎ {{ sekolah.meta.contact.phone }}
        </template>
      </span>
      <div class="flex gap-[18px]">
        <!-- <router-link to="/login" class="text-white/75 hover:text-sma-aksen-muda transition-colors"
          >E-Learning</router-link
        > -->
        <a href="#" class="text-white/75 hover:text-sma-aksen-muda transition-colors"
          >Perpustakaan</a
        >
        <a href="#" class="text-white/75 hover:text-sma-aksen-muda transition-colors">Alumni</a>
        <a href="#kontak" class="text-white/75 hover:text-sma-aksen-muda transition-colors"
          >Kontak</a
        >
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  sekolah: {
    type: Object,
    default: () => ({}),
  },
});
</script>

<style scoped></style>
