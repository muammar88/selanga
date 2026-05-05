<template>
  <!-- PRESTASI -->
  <section id="prestasi">
    <div class="container">
      <div class="section-header">
        <div>
          <span class="section-label">🏅 Kebanggaan Kami</span>
          <h2 class="section-title">Prestasi <span>Unggulan</span></h2>
        </div>
        <a href="#" class="lihat-semua">Lihat Semua →</a>
      </div>
      <div class="prestasi-grid">
        <div class="prestasi-card" v-for="prestasi in prestasiList" :key="prestasi.id">
          <div class="prestasi-ikon">{{ prestasi.icon }}</div>
          <h4>{{ prestasi.judul }}</h4>
          <p>{{ prestasi.deskripsi }}</p>
          <div class="tahun">🗓 {{ prestasi.tahun }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: "PrestasiSection",
  data() {
    return {
      prestasiList: [
        {
          id: 1,
          icon: "🥇",
          judul: "Juara 1 OSN Matematika Tingkat Provinsi",
          deskripsi:
            "Siswa kami meraih medali emas pada Olimpiade Sains Nasional bidang Matematika tingkat Provinsi Aceh.",
          tahun: "2024",
        },
        {
          id: 2,
          icon: "🏆",
          judul: "Juara Umum Paskibra Se-Provinsi Aceh",
          deskripsi:
            "Tim Paskibra SMAN 1 Selanga berhasil meraih juara umum di kejuaraan tingkat provinsi.",
          tahun: "2024",
        },
        {
          id: 3,
          icon: "📝",
          judul: "Sekolah Akreditasi A — Unggul",
          deskripsi:
            "SMAN 1 Selanga berhasil mempertahankan Akreditasi A (Unggul) oleh BAN-SM selama tiga periode berturut-turut.",
          tahun: "2023",
        },
        {
          id: 4,
          icon: "🎨",
          judul: "Juara Karya Ilmiah Remaja Tingkat Nasional",
          deskripsi:
            "Tiga siswa kami lolos ke babak nasional dan meraih penghargaan di ajang KIR tingkat nasional.",
          tahun: "2024",
        },
      ],
    };
  },
};
</script>

<style scoped>
#prestasi {
  background: white;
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
.section-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 40px;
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

.prestasi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}
.prestasi-card {
  background: var(--abu-terang);
  border-radius: 14px;
  padding: 28px 20px;
  text-align: center;
  transition: all 0.3s;
  border-bottom: 3px solid transparent;
}
.prestasi-card:hover {
  transform: translateY(-6px);
  border-bottom-color: var(--aksen);
  box-shadow: var(--shadow);
}
.prestasi-ikon {
  font-size: 40px;
  margin-bottom: 12px;
}
.prestasi-card h4 {
  font-family: "Poppins", sans-serif;
  font-size: 16px;
  margin-bottom: 8px;
  color: var(--biru-tua);
}
.prestasi-card p {
  font-size: 12.5px;
  color: var(--teks-abu);
  line-height: 1.6;
}
.prestasi-card .tahun {
  font-size: 11px;
  color: var(--aksen);
  font-weight: 700;
  margin-top: 10px;
}

@media (max-width: 1024px) {
  .prestasi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .section-header {
    flex-wrap: wrap;
    gap: 12px;
    align-items: flex-start;
  }
  .section-title {
    font-size: 24px;
  }
  .prestasi-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  .prestasi-card {
    padding: 20px 14px;
  }
  .prestasi-ikon {
    font-size: 32px;
  }
  .prestasi-card h4 {
    font-size: 14px;
  }
  .prestasi-card p {
    font-size: 11.5px;
  }
}

@media (max-width: 480px) {
  .prestasi-grid {
    grid-template-columns: 1fr;
  }
}
</style>
