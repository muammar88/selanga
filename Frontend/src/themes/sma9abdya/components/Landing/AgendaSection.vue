<template>
  <section id="agenda" class="bg-white py-11 md:py-[72px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div class="section-header flex flex-wrap md:flex-nowrap gap-3 md:gap-0 items-start md:items-end justify-between mb-10">
        <div>
          <span class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">📅 Jadwal Kegiatan</span>
          <h2 class="section-title font-poppins text-2xl md:text-[32px] text-sma-teks leading-tight">Agenda <span class="text-sma-biru">Sekolah</span></h2>
        </div>
        <a href="#" class="lihat-semua text-[13px] text-sma-biru no-underline font-semibold border-[1.5px] border-sma-biru py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-biru hover:text-white">Semua Agenda →</a>
      </div>
      
      <div class="agenda-layout grid grid-cols-1 md:grid-cols-[1fr_1.4fr] gap-6 md:gap-10 items-start">
        <!-- Kalender -->
        <div class="agenda-kalender bg-sma-abu-terang rounded-2xl p-[18px] md:p-6 md:sticky md:top-[100px]">
          <div class="kal-header flex items-center justify-between mb-5">
            <button class="kal-nav bg-transparent border-[1.5px] border-sma-abu w-8 h-8 rounded-lg cursor-pointer text-sma-teks-abu text-sm transition-all hover:bg-sma-biru hover:text-white hover:border-sma-biru">◀</button>
            <div class="kal-bulan font-poppins text-lg text-sma-biru-tua">Mei 2025</div>
            <button class="kal-nav bg-transparent border-[1.5px] border-sma-abu w-8 h-8 rounded-lg cursor-pointer text-sma-teks-abu text-sm transition-all hover:bg-sma-biru hover:text-white hover:border-sma-biru">▶</button>
          </div>
          <div class="kal-grid grid grid-cols-7 gap-1 text-center">
            <div v-for="hari in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']" :key="hari" class="kal-hari-nama text-[10px] md:text-[11px] text-sma-teks-abu font-semibold py-1.5">{{ hari }}</div>
            
            <div v-for="n in 4" :key="'empty-'+n" class="kal-tgl kosong text-xs md:text-[13px] p-[5px_2px] md:p-[7px_4px] text-black/20 cursor-default"></div>
            
            <div v-for="day in daysInMonth" :key="day.n" 
              class="kal-tgl text-xs md:text-[13px] p-[5px_2px] md:p-[7px_4px] rounded-lg cursor-pointer text-sma-teks transition-all hover:bg-sma-abu"
              :class="{ 
                'ada-event text-sma-biru font-bold bg-sma-biru-muda/10': day.event,
                'hari-ini !bg-sma-biru !text-white font-bold': day.today
              }"
            >
              {{ day.n }}
            </div>
          </div>
          <div class="mt-4 text-xs text-sma-teks-abu flex gap-4 items-center">
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 bg-sma-biru rounded-full inline-block"></span> Hari ini</span>
            <span class="flex items-center gap-1.5"><span class="w-3 h-3 bg-sma-biru-muda/20 border border-sma-biru-muda rounded-full inline-block"></span> Ada kegiatan</span>
          </div>
        </div>

        <!-- Daftar Agenda -->
        <div class="agenda-daftar flex flex-col gap-4">
          <a v-for="(item, index) in agendaItems" :key="index" class="agenda-item flex flex-wrap md:flex-nowrap gap-2.5 md:gap-5 bg-sma-abu-terang rounded-2xl p-[14px] md:p-5 border-l-4 border-sma-biru transition-all duration-[250ms] cursor-pointer no-underline text-inherit hover:translate-x-1.5 hover:border-l-sma-aksen hover:shadow-sma-shadow" href="#">
            <div class="agenda-tgl text-center min-w-full md:min-w-[52px] bg-sma-biru-tua text-white rounded-lg md:rounded-[10px] p-[8px_12px] md:p-[10px_8px] shrink-0 h-fit flex md:flex-col items-center md:justify-start gap-2 md:gap-0">
              <div class="angka font-poppins text-lg md:text-[26px] font-bold leading-none">{{ item.day }}</div>
              <div class="bln text-[11px] uppercase tracking-[.5px] opacity-80">{{ item.month }}</div>
            </div>
            <div class="agenda-isi">
              <h4 class="text-[13.5px] md:text-[15px] font-bold mb-1.5 text-sma-biru-tua">{{ item.title }}</h4>
              <p class="text-xs md:text-[13px] text-sma-teks-abu leading-[1.55]">{{ item.desc }}</p>
              <span class="agenda-tag inline-block mt-2 text-[10.5px] font-bold py-[3px] px-2.5 rounded-[10px] bg-sma-biru/10 text-sma-biru" :class="item.tagClass">
                {{ item.tag }}
              </span>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
const daysInMonth = [
  { n: 1, event: true }, { n: 2, today: true }, { n: 3 }, { n: 4 }, { n: 5, event: true },
  { n: 6 }, { n: 7, event: true }, { n: 8 }, { n: 9 }, { n: 10 },
  { n: 11 }, { n: 12 }, { n: 13, event: true }, { n: 14 }, { n: 15, event: true },
  { n: 16 }, { n: 17 }, { n: 18 }, { n: 19, event: true }, { n: 20 },
  { n: 21 }, { n: 22, event: true }, { n: 23 }, { n: 24 }, { n: 25, event: true },
  { n: 26 }, { n: 27 }, { n: 28, event: true }, { n: 29 }, { n: 30 }, { n: 31, event: true }
];

const agendaItems = [
  { day: '01', month: 'Mei', title: 'Hari Buruh Internasional — Libur Nasional', desc: 'Sekolah diliburkan dalam rangka peringatan Hari Buruh Nasional. Seluruh kegiatan belajar mengajar ditiadakan.', tag: 'Libur', tagClass: '!bg-red-600/10 !text-red-600' },
  { day: '05', month: 'Mei', title: 'Seleksi Olimpiade Matematika Internal Sekolah', desc: 'Seleksi tahap pertama olimpiade matematika tingkat sekolah untuk persiapan OSN 2025. Bertempat di Aula Utama pukul 08.00–12.00 WIB.', tag: 'Akademik' },
  { day: '07', month: 'Mei', title: 'Pertemuan Orang Tua / Wali Murid Kelas XII', desc: 'Rapat sosialisasi program persiapan UTBK dan konsultasi nilai raport semester genap. Wajib dihadiri seluruh wali murid kelas 12.', tag: 'Rapat', tagClass: '!bg-blue-600/10 !text-blue-600' },
  { day: '13', month: 'Mei', title: 'Ujian Akhir Semester (UAS) Genap 2024/2025', desc: 'Pelaksanaan Ujian Akhir Semester Genap selama 5 hari. Jadwal per mata pelajaran dapat diunduh di portal siswa.', tag: 'Ujian' },
  { day: '25', month: 'Mei', title: 'Wisuda & Pelepasan Siswa Kelas XII', desc: 'Upacara wisuda dan pelepasan resmi siswa-siswi kelas XII SMAN 1 Selanga angkatan 2022–2025. Dress code: Batik & Toga.', tag: 'Wisuda' },
  { day: '28', month: 'Mei', title: 'Pendaftaran PPDB Jalur Prestasi Dibuka', desc: 'Pembukaan resmi PPDB Jalur Prestasi Tahun Ajaran 2025/2026. Informasi lengkap dan formulir tersedia di website PPDB.', tag: 'PPDB', tagClass: '!bg-blue-600/10 !text-blue-600' }
];
</script>

<style scoped>
.shadow-sma-shadow {
  box-shadow: 0 4px 24px rgba(26,122,191,0.12);
}
</style>
