<template>
  <!-- TOPBAR -->
  <div class="topbar">
    <div class="inner">
      <span
        >📍 Jl. Pendidikan No. 1, Selanga, Aceh &nbsp;|&nbsp; ✉ info@selanga.sch.id &nbsp;|&nbsp; ☎
        (0651) 123-4567</span
      >
      <div>
        <a href="#">E-Learning</a>
        <a href="#">Perpustakaan</a>
        <a href="#">Alumni</a>
        <a href="#">Kontak</a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// TopBar is static, no reactive data needed
</script>

<style scoped>
.topbar {
  background: var(--biru-tua);
  color: rgba(255, 255, 255, 0.8);
  font-size: 12.5px;
  padding: 7px 0;
}
.topbar .inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.topbar a {
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
  margin-left: 18px;
  transition: color 0.2s;
}
.topbar a:hover {
  color: var(--aksen-muda);
}
</style>
