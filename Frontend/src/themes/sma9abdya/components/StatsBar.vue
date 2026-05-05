<template>
  <!-- STATS BAR -->
  <div class="stats-bar">
    <div class="stats-inner">
      <div class="stat-item" v-for="stat in stats" :key="stat.id">
        <span class="stat-ikon-mobile">{{ stat.icon }}</span>
        <div class="stat-angka">{{ stat.number }}</div>
        <div class="stat-label">{{ stat.label }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const stats = [
  { id: 1, icon: "🎒", number: "1.240", label: "Total Siswa" },
  { id: 2, icon: "👨‍🏫", number: "87", label: "Tenaga Pendidik" },
  { id: 3, icon: "🏅", number: "48", label: "Prestasi Tahun Ini" },
  { id: 4, icon: "⭐", number: "24", label: "Ekstrakurikuler" },
];
</script>

<style scoped>
.stats-bar {
  background: var(--biru-tua);
  padding: 0;
}
.stats-inner {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}
.stat-item {
  padding: 22px 0;
  text-align: center;
  border-right: 1px solid rgba(255, 255, 255, 0.12);
  position: relative;
  overflow: hidden;
}
.stat-item::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 3px;
  background: linear-gradient(90deg, var(--aksen), var(--aksen-muda));
  opacity: 0;
  transition: opacity 0.3s;
}
.stat-item:nth-child(2) {
  border-right: none;
}
.stat-item:nth-child(3) {
  border-right: 1px solid rgba(255, 255, 255, 0.12);
}
.stat-item:nth-child(4) {
  border-right: none;
}
.stat-angka {
  font-family: "Poppins", sans-serif;
  font-size: 32px;
  font-weight: 700;
  color: var(--aksen-muda);
  line-height: 1;
}
.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 4px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.stat-ikon-mobile {
  display: none;
  font-size: 22px;
  line-height: 1;
}

@media (max-width: 768px) {
  .stats-inner {
    grid-template-columns: repeat(2, 1fr);
    gap: 0;
  }
  .stat-item {
    padding: 20px 12px;
    border-right: 1px solid rgba(255, 255, 255, 0.12);
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .stat-item:nth-child(2) {
    border-right: none;
  }
  .stat-item:nth-child(3) {
    border-right: 1px solid rgba(255, 255, 255, 0.12);
    border-bottom: none;
  }
  .stat-item:nth-child(4) {
    border-right: none;
    border-bottom: none;
  }
  .stat-ikon-mobile {
    display: block;
  }
  .stat-angka {
    font-size: 26px;
  }
  .stat-label {
    font-size: 10px;
    letter-spacing: 0.3px;
  }
}
</style>
