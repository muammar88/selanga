<template>
  <!-- PENGUMUMAN & SOSMED -->
  <section id="pengumuman">
    <div class="container">
      <div class="pengumuman-grid">
        <div>
          <div style="margin-bottom: 28px">
            <span class="section-label">📋 Informasi Penting</span>
            <h2 class="section-title">Pengumuman <span>Terbaru</span></h2>
          </div>
          <div class="peng-scroll">
            <a class="peng-item" href="#" v-for="peng in pengumumanList" :key="peng.id">
              <div class="peng-ikon" :class="peng.iconClass">{{ peng.icon }}</div>
              <div class="peng-isi">
                <h5>{{ peng.judul }}</h5>
                <p>{{ peng.deskripsi }}</p>
                <div class="tgl">📅 {{ peng.tanggal }} — {{ peng.kategori }}</div>
              </div>
            </a>
          </div>
        </div>
        <!-- Sosial Media -->
        <div class="sosmed-panel">
          <h3>Ikuti Kami 📲</h3>
          <a class="sosmed-item" href="#" v-for="sosmed in sosmedList" :key="sosmed.id">
            <div class="sosmed-ikon" :class="sosmed.class" style="color: white; font-size: 22px">
              {{ sosmed.icon }}
            </div>
            <div class="sosmed-info">
              <div class="nama">{{ sosmed.platform }}</div>
              <div class="handle">{{ sosmed.handle }}</div>
              <div class="followers">⬆ {{ sosmed.followers }}</div>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: "PengumumanSection",
  data() {
    return {
      pengumumanList: [
        {
          id: 1,
          icon: "📢",
          judul: "Pengumuman Hasil Seleksi PPDB Jalur Zonasi 2025",
          deskripsi:
            "Siswa yang lulus seleksi diharapkan melakukan daftar ulang pada 10–15 Juni 2025",
          tanggal: "2 Mei 2025",
          kategori: "Penting",
          iconClass: "",
        },
        {
          id: 2,
          icon: "🚨",
          judul: "Jadwal Ujian Akhir Semester Genap 2024/2025",
          deskripsi: "UAS dilaksanakan tanggal 13–17 Mei 2025. Harap persiapkan diri dengan baik.",
          tanggal: "30 April 2025",
          kategori: "Akademik",
          iconClass: "merah",
        },
        {
          id: 3,
          icon: "📄",
          judul: "Pengisian Kartu Rencana Studi (KRS) Semester Ganjil 2025/2026",
          deskripsi:
            "Pengisian KRS dilakukan secara online melalui portal akademik mulai 20 Mei 2025",
          tanggal: "28 April 2025",
          kategori: "Akademik",
          iconClass: "biru",
        },
        {
          id: 4,
          icon: "🏆",
          judul: "Pendaftaran Peserta Olimpiade Sains Nasional (OSN) 2025",
          deskripsi:
            "Siswa berprestasi di bidang Matematika, Fisika, Kimia, Biologi, dan Informatika dapat mendaftar.",
          tanggal: "22 April 2025",
          kategori: "Kompetisi",
          iconClass: "",
        },
        {
          id: 5,
          icon: "🎽",
          judul: "Pembentukan Tim Olahraga untuk O2SN Tingkat Kabupaten",
          deskripsi:
            "Seleksi atlet sekolah untuk O2SN dilaksanakan 8 Mei 2025 di Lapangan SMAN 1 Selanga.",
          tanggal: "15 April 2025",
          kategori: "Olahraga",
          iconClass: "",
        },
      ],
      sosmedList: [
        {
          id: 1,
          platform: "Instagram",
          handle: "@sman1selanga_official",
          followers: "12.4K Pengikut",
          icon: "📷",
          class: "ig",
        },
        {
          id: 2,
          platform: "Facebook",
          handle: "SMAN 1 Selanga Official",
          followers: "8.7K Likes",
          icon: "👤",
          class: "fb",
        },
        {
          id: 3,
          platform: "YouTube",
          handle: "SMAN 1 Selanga",
          followers: "3.2K Subscriber",
          icon: "▶",
          class: "yt",
        },
        {
          id: 4,
          platform: "Twitter / X",
          handle: "@SMAN1_Selanga",
          followers: "2.1K Pengikut",
          icon: "🐦",
          class: "tw",
        },
      ],
    };
  },
};
</script>

<style scoped>
#pengumuman {
  background: var(--abu-terang);
  padding: 60px 0;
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
.pengumuman-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 32px;
}
.peng-scroll {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
  padding-right: 8px;
}
.peng-scroll::-webkit-scrollbar {
  width: 4px;
}
.peng-scroll::-webkit-scrollbar-track {
  background: var(--abu);
  border-radius: 2px;
}
.peng-scroll::-webkit-scrollbar-thumb {
  background: var(--biru-muda);
  border-radius: 2px;
}
.peng-item {
  background: white;
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  text-decoration: none;
  color: inherit;
  transition: all 0.2s;
}
.peng-item:hover {
  box-shadow: var(--shadow);
  transform: translateX(4px);
}
.peng-ikon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: rgba(26, 122, 191, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}
.peng-ikon.merah {
  background: rgba(220, 38, 38, 0.1);
}
.peng-ikon.biru {
  background: rgba(37, 99, 235, 0.1);
}
.peng-isi h5 {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
}
.peng-isi p {
  font-size: 12px;
  color: var(--teks-abu);
}
.peng-isi .tgl {
  font-size: 11px;
  color: var(--biru-muda);
  font-weight: 600;
  margin-top: 4px;
}

.sosmed-panel {
  background: white;
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--shadow);
}
.sosmed-panel h3 {
  font-family: "Poppins", sans-serif;
  font-size: 18px;
  margin-bottom: 18px;
}
.sosmed-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px solid var(--abu);
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s;
}
.sosmed-item:hover {
  transform: translateX(4px);
}
.sosmed-item:last-child {
  border-bottom: none;
}
.sosmed-ikon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}
.ig {
  background: linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888);
}
.fb {
  background: #1877f2;
}
.yt {
  background: #ff0000;
}
.tw {
  background: #1da1f2;
}
.sosmed-info .nama {
  font-size: 14px;
  font-weight: 600;
}
.sosmed-info .handle {
  font-size: 12px;
  color: var(--teks-abu);
}
.sosmed-info .followers {
  font-size: 11px;
  color: var(--biru-muda);
  font-weight: 700;
}

@media (max-width: 768px) {
  #pengumuman {
    padding: 44px 0;
  }
  .pengumuman-grid {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .peng-scroll {
    max-height: none;
    overflow-y: visible;
    padding-right: 0;
  }
  .peng-item {
    padding: 14px 16px;
    gap: 12px;
  }
  .peng-ikon {
    width: 38px;
    height: 38px;
    font-size: 18px;
  }
  .peng-isi h5 {
    font-size: 13px;
  }
  .peng-isi p {
    font-size: 11.5px;
  }
  .sosmed-panel {
    padding: 18px;
  }
  .sosmed-ikon {
    width: 36px;
    height: 36px;
    font-size: 16px;
  }
}
</style>
