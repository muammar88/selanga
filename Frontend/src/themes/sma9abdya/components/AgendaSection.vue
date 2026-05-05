<template>
  <!-- AGENDA -->
  <section id="agenda">
    <div class="container">
      <div class="section-header">
        <div>
          <span class="section-label">📅 Jadwal Kegiatan</span>
          <h2 class="section-title">Agenda <span>Sekolah</span></h2>
        </div>
        <a href="#" class="lihat-semua">Semua Agenda →</a>
      </div>
      <div class="agenda-layout">
        <!-- Kalender -->
        <div class="agenda-kalender">
          <div class="kal-header">
            <button class="kal-nav">◀</button>
            <div class="kal-bulan">Mei 2025</div>
            <button class="kal-nav">▶</button>
          </div>
          <div class="kal-grid">
            <div class="kal-hari-nama">Min</div>
            <div class="kal-hari-nama">Sen</div>
            <div class="kal-hari-nama">Sel</div>
            <div class="kal-hari-nama">Rab</div>
            <div class="kal-hari-nama">Kam</div>
            <div class="kal-hari-nama">Jum</div>
            <div class="kal-hari-nama">Sab</div>
            <!-- Row 1 -->
            <div class="kal-tgl kosong"></div>
            <div class="kal-tgl kosong"></div>
            <div class="kal-tgl kosong"></div>
            <div class="kal-tgl kosong"></div>
            <div class="kal-tgl ada-event">1</div>
            <div class="kal-tgl hari-ini">2</div>
            <div class="kal-tgl">3</div>
            <!-- Row 2 -->
            <div class="kal-tgl">4</div>
            <div class="kal-tgl ada-event">5</div>
            <div class="kal-tgl">6</div>
            <div class="kal-tgl ada-event">7</div>
            <div class="kal-tgl">8</div>
            <div class="kal-tgl">9</div>
            <div class="kal-tgl">10</div>
            <!-- Row 3 -->
            <div class="kal-tgl">11</div>
            <div class="kal-tgl">12</div>
            <div class="kal-tgl ada-event">13</div>
            <div class="kal-tgl">14</div>
            <div class="kal-tgl ada-event">15</div>
            <div class="kal-tgl">16</div>
            <div class="kal-tgl">17</div>
            <!-- Row 4 -->
            <div class="kal-tgl">18</div>
            <div class="kal-tgl ada-event">19</div>
            <div class="kal-tgl">20</div>
            <div class="kal-tgl">21</div>
            <div class="kal-tgl ada-event">22</div>
            <div class="kal-tgl">23</div>
            <div class="kal-tgl">24</div>
            <!-- Row 5 -->
            <div class="kal-tgl ada-event">25</div>
            <div class="kal-tgl">26</div>
            <div class="kal-tgl">27</div>
            <div class="kal-tgl ada-event">28</div>
            <div class="kal-tgl">29</div>
            <div class="kal-tgl">30</div>
            <div class="kal-tgl ada-event">31</div>
          </div>
          <div
            style="
              margin-top: 16px;
              font-size: 12px;
              color: var(--teks-abu);
              display: flex;
              gap: 16px;
              align-items: center;
            "
          >
            <span style="display: flex; align-items: center; gap: 6px"
              ><span
                style="
                  width: 12px;
                  height: 12px;
                  background: var(--biru);
                  border-radius: 50%;
                  display: inline-block;
                "
              ></span>
              Hari ini</span
            >
            <span style="display: flex; align-items: center; gap: 6px"
              ><span
                style="
                  width: 12px;
                  height: 12px;
                  background: rgba(58, 174, 224, 0.2);
                  border-radius: 50%;
                  display: inline-block;
                  border: 1px solid var(--biru-muda);
                "
              ></span>
              Ada kegiatan</span
            >
          </div>
        </div>
        <!-- Daftar Agenda -->
        <div class="agenda-daftar">
          <a class="agenda-item" href="#" v-for="agenda in agendaList" :key="agenda.id">
            <div class="agenda-tgl">
              <div class="angka">{{ agenda.tanggal }}</div>
              <div class="bln">{{ agenda.bulan }}</div>
            </div>
            <div class="agenda-isi">
              <h4>{{ agenda.judul }}</h4>
              <p>{{ agenda.deskripsi }}</p>
              <span class="agenda-tag" :class="agenda.tagClass">{{ agenda.tag }}</span>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: "AgendaSection",
  data() {
    return {
      agendaList: [
        {
          id: 1,
          tanggal: "01",
          bulan: "Mei",
          judul: "Hari Buruh Internasional — Libur Nasional",
          deskripsi:
            "Sekolah diliburkan dalam rangka peringatan Hari Buruh Nasional. Seluruh kegiatan belajar mengajar ditiadakan.",
          tag: "Libur",
          tagClass: "merah",
        },
        {
          id: 2,
          tanggal: "05",
          bulan: "Mei",
          judul: "Seleksi Olimpiade Matematika Internal Sekolah",
          deskripsi:
            "Seleksi tahap pertama olimpiade matematika tingkat sekolah untuk persiapan OSN 2025. Bertempat di Aula Utama pukul 08.00–12.00 WIB.",
          tag: "Akademik",
          tagClass: "",
        },
        {
          id: 3,
          tanggal: "07",
          bulan: "Mei",
          judul: "Pertemuan Orang Tua / Wali Murid Kelas XII",
          deskripsi:
            "Rapat sosialisasi program persiapan UTBK dan konsultasi nilai raport semester genap. Wajib dihadiri seluruh wali murid kelas 12.",
          tag: "Rapat",
          tagClass: "biru",
        },
        {
          id: 4,
          tanggal: "13",
          bulan: "Mei",
          judul: "Ujian Akhir Semester (UAS) Genap 2024/2025",
          deskripsi:
            "Pelaksanaan Ujian Akhir Semester Genap selama 5 hari. Jadwal per mata pelajaran dapat diunduh di portal siswa.",
          tag: "Ujian",
          tagClass: "",
        },
        {
          id: 5,
          tanggal: "25",
          bulan: "Mei",
          judul: "Wisuda & Pelepasan Siswa Kelas XII",
          deskripsi:
            "Upacara wisuda dan pelepasan resmi siswa-siswi kelas XII SMAN 1 Selanga angkatan 2022–2025. Dress code: Batik & Toga.",
          tag: "Wisuda",
          tagClass: "",
        },
        {
          id: 6,
          tanggal: "28",
          bulan: "Mei",
          judul: "Pendaftaran PPDB Jalur Prestasi Dibuka",
          deskripsi:
            "Pembukaan resmi PPDB Jalur Prestasi Tahun Ajaran 2025/2026. Informasi lengkap dan formulir tersedia di website PPDB.",
          tag: "PPDB",
          tagClass: "biru",
        },
      ],
    };
  },
};
</script>

<style scoped>
#agenda {
  background: white;
}
.agenda-layout {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 40px;
  align-items: start;
}
.agenda-kalender {
  background: var(--abu-terang);
  border-radius: var(--radius);
  padding: 24px;
  position: sticky;
  top: 100px;
}
.kal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}
.kal-bulan {
  font-family: "Poppins", sans-serif;
  font-size: 18px;
  color: var(--biru-tua);
}
.kal-nav {
  background: none;
  border: 1.5px solid var(--abu);
  width: 32px;
  height: 32px;
  border-radius: 8px;
  cursor: pointer;
  color: var(--teks-abu);
  font-size: 14px;
  transition: all 0.2s;
}
.kal-nav:hover {
  background: var(--biru);
  color: white;
  border-color: var(--biru);
}
.kal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  text-align: center;
}
.kal-hari-nama {
  font-size: 11px;
  color: var(--teks-abu);
  font-weight: 600;
  padding: 6px 0;
}
.kal-tgl {
  font-size: 13px;
  padding: 7px 4px;
  border-radius: 8px;
  cursor: pointer;
  color: var(--teks);
  transition: all 0.15s;
}
.kal-tgl:hover {
  background: var(--abu);
}
.kal-tgl.ada-event {
  color: var(--biru);
  font-weight: 700;
  background: rgba(58, 174, 224, 0.1);
}
.kal-tgl.hari-ini {
  background: var(--biru);
  color: white !important;
  font-weight: 700;
}
.kal-tgl.kosong {
  color: rgba(0, 0, 0, 0.2);
  cursor: default;
}

.agenda-daftar {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.agenda-item {
  display: flex;
  gap: 20px;
  background: var(--abu-terang);
  border-radius: 14px;
  padding: 20px;
  border-left: 4px solid var(--biru);
  transition: all 0.25s;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
}
.agenda-item:hover {
  transform: translateX(6px);
  border-left-color: var(--aksen);
  box-shadow: var(--shadow);
}
.agenda-tgl {
  text-align: center;
  min-width: 52px;
  background: var(--biru-tua);
  color: white;
  border-radius: 10px;
  padding: 10px 8px;
  flex-shrink: 0;
  height: fit-content;
}
.agenda-tgl .angka {
  font-family: "Poppins", sans-serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 1;
}
.agenda-tgl .bln {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  opacity: 0.8;
}
.agenda-isi h4 {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 6px;
  color: var(--biru-tua);
}
.agenda-isi p {
  font-size: 13px;
  color: var(--teks-abu);
  line-height: 1.55;
}
.agenda-tag {
  display: inline-block;
  margin-top: 8px;
  font-size: 10.5px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 10px;
  background: rgba(26, 122, 191, 0.1);
  color: var(--biru);
}
.agenda-tag.merah {
  background: rgba(220, 38, 38, 0.08);
  color: #dc2626;
}
.agenda-tag.biru {
  background: rgba(37, 99, 235, 0.08);
  color: #2563eb;
}

@media (max-width: 768px) {
  .agenda-layout {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .agenda-kalender {
    position: static;
    padding: 18px;
  }
  .kal-tgl {
    font-size: 12px;
    padding: 5px 2px;
  }
  .kal-hari-nama {
    font-size: 10px;
  }
  .agenda-item {
    padding: 14px;
    gap: 12px;
  }
  .agenda-tgl {
    min-width: 44px;
  }
  .agenda-tgl .angka {
    font-size: 20px;
  }
  .agenda-isi h4 {
    font-size: 13.5px;
  }
  .agenda-isi p {
    font-size: 12px;
  }
}
</style>
