<template>
  <!-- BERITA -->
  <section id="berita">
    <div class="container">
      <div class="section-header">
        <div>
          <span class="section-label">📰 Informasi Terkini</span>
          <h2 class="section-title">Berita & <span>Pengumuman</span></h2>
        </div>
        <a href="#" class="lihat-semua">Semua Berita →</a>
      </div>
      <div class="berita-grid">
        <!-- Berita Utama -->
        <a class="berita-utama" href="#">
          <div class="gambar">
            <img
              src="https://picsum.photos/seed/schoolbuild/700/300"
              alt="Berita Utama"
              style="width: 100%; height: 100%; object-fit: cover; display: block"
            />
            <span class="kategori-badge">Unggulan</span>
          </div>
          <div class="isi">
            <div class="meta">
              <span>📅 2 Mei 2025</span>
              <span>👤 Humas SMAN 1 Selanga</span>
              <span>👁 1.204 dibaca</span>
            </div>
            <h3>
              SMAN 1 Selanga Raih Peringkat Terbaik Ujian Nasional Tingkat Kabupaten Tahun 2025
            </h3>
            <p>
              Hasil ujian nasional telah diumumkan oleh Dinas Pendidikan Kabupaten. SMAN 1 Selanga
              berhasil meraih peringkat pertama dengan rata-rata nilai tertinggi dibanding sekolah
              lain di wilayah ini. Capaian luar biasa ini merupakan buah dari kerja keras seluruh
              sivitas akademika...
            </p>
          </div>
        </a>
        <!-- Berita Kecil -->
        <div class="berita-list">
          <a class="berita-kecil" href="#" v-for="berita in beritaKecil" :key="berita.id">
            <div class="thumb" style="overflow: hidden">
              <img
                :src="berita.image"
                alt="Berita"
                style="width: 100%; height: 100%; object-fit: cover; display: block"
              />
            </div>
            <div class="isi">
              <div class="kategori">{{ berita.kategori }}</div>
              <h4>{{ berita.judul }}</h4>
              <div class="tgl">📅 {{ berita.tanggal }}</div>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: "BeritaSection",
  data() {
    return {
      beritaKecil: [
        {
          id: 1,
          image: "https://picsum.photos/seed/mathclass/200/150",
          kategori: "Akademik",
          judul: "Peluncuran Program Kelas Unggulan Matematika dan Sains TA 2025/2026",
          tanggal: "30 April 2025",
        },
        {
          id: 2,
          image: "https://picsum.photos/seed/ceremony/200/150",
          kategori: "Prestasi",
          judul: "Tim Paskibra SMAN 1 Selanga Juara 1 Tingkat Provinsi Aceh 2025",
          tanggal: "25 April 2025",
        },
        {
          id: 3,
          image: "https://picsum.photos/seed/artfest/200/150",
          kategori: "Kegiatan",
          judul: "Festival Seni & Budaya Tahunan SMAN 1 Selanga Sukses Digelar",
          tanggal: "18 April 2025",
        },
        {
          id: 4,
          image: "https://picsum.photos/seed/computer/200/150",
          kategori: "Fasilitas",
          judul: "Laboratorium Komputer Baru Berteknologi AI Resmi Dibuka untuk Siswa",
          tanggal: "10 April 2025",
        },
      ],
    };
  },
};
</script>

<style scoped>
section {
  padding: 72px 0;
}
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}
.section-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 40px;
}
.section-label {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: var(--biru-muda);
  margin-bottom: 8px;
}
.section-title {
  font-family: "Poppins", sans-serif;
  font-size: 32px;
  color: var(--teks);
  line-height: 1.2;
}
.section-title span {
  color: var(--biru);
}
.lihat-semua {
  font-size: 13px;
  color: var(--biru);
  text-decoration: none;
  font-weight: 600;
  border: 1.5px solid var(--biru);
  padding: 8px 18px;
  border-radius: 20px;
  transition: all 0.2s;
  white-space: nowrap;
  display: inline-block;
}
.lihat-semua:hover {
  background: var(--biru);
  color: white;
}

#berita {
  background: var(--abu-terang);
}
.berita-grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 24px;
}
.berita-utama {
  background: white;
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow);
  transition: transform 0.3s;
  text-decoration: none;
  color: inherit;
  display: block;
}
.berita-utama:hover {
  transform: translateY(-4px);
}
.berita-utama .gambar {
  height: 240px;
  background: linear-gradient(135deg, #1a7abf, #3aaee0);
  position: relative;
  overflow: hidden;
}
.berita-utama .gambar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.9;
}
.berita-utama .gambar .kategori-badge {
  position: absolute;
  top: 16px;
  left: 16px;
  background: var(--aksen);
  color: var(--biru-tua);
  font-size: 11px;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.berita-utama .isi {
  padding: 24px;
}
.berita-utama .meta {
  font-size: 12px;
  color: var(--teks-abu);
  margin-bottom: 10px;
  display: flex;
  gap: 16px;
}
.berita-utama h3 {
  font-family: "Poppins", sans-serif;
  font-size: 20px;
  color: var(--teks);
  margin-bottom: 10px;
  line-height: 1.35;
}
.berita-utama p {
  font-size: 13.5px;
  color: var(--teks-abu);
  line-height: 1.65;
}

.berita-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.berita-kecil {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--shadow);
  display: flex;
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s;
}
.berita-kecil:hover {
  transform: translateX(4px);
}
.berita-kecil .thumb {
  width: 100px;
  min-height: 90px;
  flex-shrink: 0;
  background: linear-gradient(135deg, #1a7abf, #3aaee0);
  position: relative;
  overflow: hidden;
}
.berita-kecil .thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.berita-kecil .isi {
  padding: 14px 16px;
  flex: 1;
}
.berita-kecil .kategori {
  font-size: 10px;
  font-weight: 700;
  color: var(--biru-muda);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin-bottom: 5px;
}
.berita-kecil h4 {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--teks);
  line-height: 1.4;
  margin-bottom: 6px;
}
.berita-kecil .tgl {
  font-size: 11px;
  color: var(--teks-abu);
}

@media (max-width: 768px) {
  section {
    padding: 44px 0;
  }
  .container {
    padding: 0 16px;
  }
  .section-title {
    font-size: 24px;
  }
  .berita-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .berita-utama .gambar {
    height: 180px;
  }
  .berita-utama .isi {
    padding: 18px;
  }
  .berita-utama h3 {
    font-size: 17px;
  }
  .berita-utama .meta {
    flex-wrap: wrap;
    gap: 6px;
  }
  .berita-list {
    gap: 12px;
  }
  .berita-kecil .thumb {
    width: 82px;
    min-height: 80px;
  }
  .berita-kecil .isi {
    padding: 10px 12px;
  }
  .berita-kecil h4 {
    font-size: 13px;
  }
}
</style>
