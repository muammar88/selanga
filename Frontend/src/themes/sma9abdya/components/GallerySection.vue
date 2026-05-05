<template>
  <!-- GALLERY -->
  <section id="gallery">
    <div class="container">
      <div class="section-header">
        <div>
          <span class="section-label">📸 Dokumentasi Kegiatan</span>
          <h2 class="section-title">Galeri <span>Foto</span></h2>
        </div>
        <a href="#" class="lihat-semua">Semua Foto →</a>
      </div>
      <div class="gallery-tabs">
        <button class="gallery-tab aktif" @click="pilihTab">Semua</button>
        <button class="gallery-tab" @click="pilihTab">Akademik</button>
        <button class="gallery-tab" @click="pilihTab">Pramuka</button>
        <button class="gallery-tab" @click="pilihTab">Olahraga</button>
        <button class="gallery-tab" @click="pilihTab">Seni Budaya</button>
        <button class="gallery-tab" @click="pilihTab">PPDB</button>
      </div>
      <div class="gallery-masonry">
        <div
          class="gallery-item"
          v-for="(item, index) in galeryItems"
          :key="index"
          :class="`g${index + 1}`"
        >
          <div class="img-wrap">
            <img
              :src="item.image"
              :alt="item.title"
              style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover"
            />
          </div>
          <div class="hover-overlay">
            <p>{{ item.title }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: "GallerySection",
  data() {
    return {
      galeryItems: [
        {
          image: "https://picsum.photos/seed/upacara/700/460",
          title: "🏫 Upacara Kemerdekaan 17 Agustus 2024",
        },
        {
          image: "https://picsum.photos/seed/labipa/400/280",
          title: "🔬 Praktikum Laboratorium IPA",
        },
        {
          image: "https://picsum.photos/seed/futsal/400/280",
          title: "⚽ Turnamen Futsal Antar Kelas",
        },
        { image: "https://picsum.photos/seed/pentas/700/280", title: "🎭 Pentas Seni Akhir Tahun" },
        {
          image: "https://picsum.photos/seed/pramuka/400/280",
          title: "🏕 Kemah Pramuka Tingkat Kwartir",
        },
        { image: "https://picsum.photos/seed/wisuda/400/280", title: "🎓 Wisuda Kelas XII 2024" },
        { image: "https://picsum.photos/seed/lomba/400/280", title: "💻 Lomba IT & Pemrograman" },
      ],
    };
  },
  methods: {
    pilihTab(event) {
      // Remove active class from all tabs
      document.querySelectorAll(".gallery-tab").forEach((tab) => {
        tab.classList.remove("aktif");
      });
      // Add active class to clicked tab
      event.target.classList.add("aktif");
    },
  },
};
</script>

<style scoped>
#gallery {
  background: var(--biru-tua);
}
#gallery :deep(.section-label) {
  color: var(--aksen-muda);
}
#gallery :deep(.section-title) {
  color: white;
}
#gallery :deep(.section-title span) {
  color: var(--aksen-muda);
}
#gallery :deep(.lihat-semua) {
  color: var(--aksen-muda);
  border-color: var(--aksen-muda);
}
#gallery :deep(.lihat-semua:hover) {
  background: var(--aksen-muda);
  color: var(--biru-tua);
}

.gallery-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 28px;
}
.gallery-tab {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
  border: 1.5px solid rgba(255, 255, 255, 0.15);
  padding: 8px 18px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  font-family: "Poppins", sans-serif;
}
.gallery-tab.aktif,
.gallery-tab:hover {
  background: var(--aksen);
  color: var(--biru-tua);
  border-color: var(--aksen);
}
.gallery-masonry {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: auto;
  gap: 14px;
}
.gallery-item {
  border-radius: 12px;
  overflow: hidden;
  position: relative;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.08);
}
.gallery-item:nth-child(1) {
  grid-column: span 2;
  grid-row: span 2;
}
.gallery-item:nth-child(4) {
  grid-column: span 2;
}
.gallery-item .img-wrap {
  width: 100%;
  padding-top: 70%;
  position: relative;
  overflow: hidden;
}
.gallery-item:nth-child(1) .img-wrap {
  padding-top: 65%;
}
.gallery-item .img-wrap img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s;
}
.gallery-item:hover .img-wrap img {
  transform: scale(1.08);
}
.gallery-item .hover-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(13, 79, 130, 0.85) 0%, transparent 60%);
  opacity: 0;
  transition: opacity 0.3s;
  display: flex;
  align-items: flex-end;
  padding: 16px;
}
.gallery-item:hover .hover-overlay {
  opacity: 1;
}
.hover-overlay p {
  color: white;
  font-size: 13px;
  font-weight: 600;
}

/* Gradient backgrounds */
.g1 {
  background: linear-gradient(135deg, #1a7abf 0%, #3aaee0 100%);
}
.g2 {
  background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 100%);
}
.g3 {
  background: linear-gradient(135deg, #1d6aaa 0%, #2e8fcf 100%);
}
.g4 {
  background: linear-gradient(135deg, #0d3d72 0%, #1d6aaa 100%);
}
.g5 {
  background: linear-gradient(135deg, #050d1f 0%, #0d3d72 100%);
}
.g6 {
  background: linear-gradient(135deg, #f07b1a 0%, #f5a94a 100%);
}
.g7 {
  background: linear-gradient(135deg, #0d4f82 0%, #3aaee0 100%);
}

@media (max-width: 1024px) {
  .gallery-masonry {
    grid-template-columns: repeat(3, 1fr);
  }
  .gallery-item:nth-child(1) {
    grid-column: span 2;
    grid-row: span 1;
  }
  .gallery-item:nth-child(4) {
    grid-column: span 1;
  }
}

@media (max-width: 768px) {
  .gallery-tabs {
    flex-wrap: wrap;
    gap: 6px;
  }
  .gallery-tab {
    font-size: 12px;
    padding: 6px 14px;
  }
  .gallery-masonry {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .gallery-item:nth-child(1) {
    grid-column: span 2;
    grid-row: span 1;
  }
  .gallery-item:nth-child(4) {
    grid-column: span 2;
  }
  .hover-overlay {
    opacity: 1;
  }
}

@media (max-width: 480px) {
  .gallery-masonry {
    grid-template-columns: 1fr;
  }
  .gallery-item:nth-child(1),
  .gallery-item:nth-child(4) {
    grid-column: span 1;
  }
}
</style>
