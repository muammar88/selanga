<template>
  <!-- FOOTER -->
  <footer>
    <!-- Aksen warna atas -->
    <div class="footer-strip"></div>

    <div class="footer-main">
      <!-- Kolom 1: Brand & Kontak -->
      <div class="footer-brand">
        <div class="logo">
          <div
            class="logo-icon"
            style="background: linear-gradient(135deg, #3aaee0, #1a7abf); flex-shrink: 0"
          >
            S
          </div>
          <div class="logo-text">
            <div class="nama">SMAN 1 Selanga</div>
            <div class="tagline">Unggul · Berkarakter · Berprestasi</div>
          </div>
        </div>
        <p class="desc">
          Sekolah Menengah Atas Negeri 1 Selanga adalah lembaga pendidikan menengah unggulan di
          Kabupaten Aceh Barat, berkomitmen menghasilkan lulusan berakhlak mulia dan berprestasi.
        </p>
        <div class="kontak">
          <div>
            <span class="ikon">📍</span><span>Jl. Pendidikan No. 1, Selanga, Aceh Barat 23611</span>
          </div>
          <div><span class="ikon">📞</span><span>(0651) 123-4567</span></div>
          <div><span class="ikon">✉</span><span>info@selanga.sch.id</span></div>
          <div><span class="ikon">⏰</span><span>Senin–Jumat, 07.00–16.00 WIB</span></div>
        </div>
      </div>

      <!-- Kolom 2: Menu Utama -->
      <div class="footer-col">
        <h5>Menu Utama</h5>
        <ul>
          <li><a href="#">Beranda</a></li>
          <li><a href="#">Profil Sekolah</a></li>
          <li><a href="#">Visi &amp; Misi</a></li>
          <li><a href="#">Struktur Organisasi</a></li>
          <li><a href="#">Tenaga Pendidik</a></li>
          <li><a href="#">Fasilitas</a></li>
        </ul>
      </div>

      <!-- Kolom 3: Akademik -->
      <div class="footer-col">
        <h5>Akademik</h5>
        <ul>
          <li><a href="#">Program Pelajaran</a></li>
          <li><a href="#">Jadwal Pelajaran</a></li>
          <li><a href="#">Kalender Akademik</a></li>
          <li><a href="#">E-Learning</a></li>
          <li><a href="#">Perpustakaan</a></li>
          <li><a href="#">Ekstrakurikuler</a></li>
        </ul>
      </div>

      <!-- Kolom 4: Informasi -->
      <div class="footer-col">
        <h5>Informasi</h5>
        <ul>
          <li><a href="#">PPDB 2025/2026</a></li>
          <li><a href="#berita">Berita &amp; Artikel</a></li>
          <li><a href="#gallery">Galeri Foto</a></li>
          <li><a href="#agenda">Agenda Sekolah</a></li>
          <li><a href="#prestasi">Prestasi</a></li>
          <li><a href="#">Kontak Kami</a></li>
        </ul>
      </div>
    </div>

    <!-- Bottom bar -->
    <div class="footer-bottom">
      <span>&copy; 2025 SMAN 1 Selanga — Hak Cipta Dilindungi</span>
      <div class="footer-bottom-links">
        <a href="#">Kebijakan Privasi</a>
        <span class="footer-bottom-sep"></span>
        <a href="#">Sitemap</a>
        <span class="footer-bottom-sep"></span>
        <a href="https://selanga.com">Selanga.com</a>
      </div>
    </div>
  </footer>
</template>

<script>
export default {
  name: "Footer",
};
</script>

<style scoped>
footer {
  background: #050d1f;
  color: rgba(255, 255, 255, 0.75);
}
.footer-strip {
  height: 4px;
  background: linear-gradient(90deg, #1a7abf, #3aaee0, #f07b1a, #f5a94a);
}
.footer-main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 60px 32px 48px;
  display: grid;
  grid-template-columns: 1.8fr 1fr 1fr 1fr;
  gap: 48px;
  align-items: start;
}

.footer-brand .logo {
  display: flex;
  align-items: center;
  gap: 14px;
  text-decoration: none;
  margin-bottom: 0;
}
.footer-brand .logo-icon {
  width: 52px;
  height: 52px;
  min-width: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
  font-weight: 700;
  font-family: "Poppins", sans-serif;
  box-shadow: 0 2px 12px rgba(26, 122, 191, 0.25);
}
.footer-brand .logo-text {
  min-width: 0;
}
.footer-brand .logo-text .nama {
  font-family: "Poppins", sans-serif;
  font-size: 17px;
  font-weight: 700;
  color: white;
  line-height: 1.1;
}
.footer-brand .logo-text .tagline {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  font-weight: 400;
  letter-spacing: 0.3px;
}
.footer-brand .desc {
  font-size: 13px;
  line-height: 1.75;
  margin-top: 14px;
  color: rgba(255, 255, 255, 0.55);
}
.footer-brand .kontak {
  margin-top: 20px;
}
.footer-brand .kontak div {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-bottom: 9px;
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.55);
}

.footer-col h5 {
  color: white;
  font-size: 13.5px;
  font-weight: 700;
  margin-bottom: 16px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  letter-spacing: 0.3px;
}
.footer-col ul {
  list-style: none;
  padding: 0;
  margin: 0;
}
.footer-col ul li {
  margin-bottom: 9px;
}
.footer-col ul li a {
  color: rgba(255, 255, 255, 0.55);
  text-decoration: none;
  font-size: 13px;
  transition: color 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.footer-col ul li a::before {
  content: "";
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgba(58, 174, 224, 0.4);
  flex-shrink: 0;
  transition: background 0.2s;
}
.footer-col ul li a:hover {
  color: var(--aksen-muda);
}
.footer-col ul li a:hover::before {
  background: var(--aksen);
}

.footer-bottom {
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  padding: 18px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.35);
  flex-wrap: wrap;
}
.footer-bottom a {
  color: rgba(255, 255, 255, 0.4);
  text-decoration: none;
  transition: color 0.2s;
}
.footer-bottom a:hover {
  color: rgba(255, 255, 255, 0.7);
}
.footer-bottom-links {
  display: flex;
  align-items: center;
  gap: 16px;
}
.footer-bottom-sep {
  width: 1px;
  height: 12px;
  background: rgba(255, 255, 255, 0.15);
  display: inline-block;
}

@media (max-width: 1024px) {
  .footer-main {
    grid-template-columns: 1fr 1fr;
    gap: 32px;
  }
  .footer-brand {
    grid-column: span 2;
  }
}

@media (max-width: 768px) {
  .footer-main {
    grid-template-columns: 1fr 1fr;
    gap: 28px 20px;
    padding: 36px 16px 28px;
  }
  .footer-brand {
    grid-column: 1 / -1;
    display: block;
  }
  .footer-brand .desc {
    font-size: 12.5px;
  }
  .footer-brand .kontak div {
    font-size: 12px;
  }
  .footer-col h5 {
    font-size: 13px;
    margin-bottom: 12px;
  }
  .footer-col ul li a {
    font-size: 12.5px;
  }
  .footer-bottom {
    flex-direction: column;
    text-align: center;
    gap: 8px;
    padding: 16px;
    font-size: 11px;
  }
  .footer-bottom-links {
    gap: 12px;
    flex-wrap: wrap;
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .footer-main {
    grid-template-columns: 1fr;
    gap: 24px;
    padding: 32px 16px 24px;
  }
  .footer-col {
    padding-bottom: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .footer-col:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
}
</style>
