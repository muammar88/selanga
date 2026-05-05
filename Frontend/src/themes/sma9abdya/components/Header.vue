<script setup lang="ts">
import { ref } from 'vue';

const navOpen = ref(false);

const toggleNav = () => {
  navOpen.value = !navOpen.value;
};

const closeNav = () => {
  navOpen.value = false;
};
</script>

<template>
  <!-- NAV OVERLAY -->
  <div class="nav-overlay" :class="{ aktif: navOpen }" @click="closeNav"></div>

  <!-- HEADER -->
  <header>
    <div class="header-inner">
      <a class="logo" href="#">
        <div class="logo-icon">S</div>
        <div class="logo-text">
          <div class="nama">SMAN 1 Selanga</div>
          <div class="tagline">Unggul · Berkarakter · Berprestasi</div>
        </div>
      </a>

      <nav :class="{ buka: navOpen }">
        <div class="nav-header-mobile">
          <div class="nav-logo">
            <div class="nav-logo-icon">S</div>
            <div>
              <div class="nav-logo-text">SMAN 1 Selanga</div>
              <div class="nav-logo-sub">Unggul · Berkarakter · Berprestasi</div>
            </div>
          </div>

          <button class="nav-tutup-btn" @click="closeNav">✕</button>
        </div>

        <div class="nav-sekolah-info-mobile">
          <span>📍</span>
          <span>Jl. Pendidikan No. 1, Selanga, Aceh</span>
        </div>

        <ul>
          <li><a href="#" class="aktif" @click="closeNav">Beranda</a></li>
          <li><a href="#berita" @click="closeNav">Berita</a></li>
          <li><a href="#agenda" @click="closeNav">Agenda</a></li>
          <li><a href="#gallery" @click="closeNav">Galeri</a></li>
          <li><a href="#prestasi" @click="closeNav">Prestasi</a></li>
          <li><a href="#" class="btn-ppdb" @click="closeNav">🎓 PPDB 2025</a></li>
        </ul>

        <div class="nav-footer-mobile">© 2025 SMAN 1 Selanga</div>
      </nav>

      <button
        class="hamburger"
        :class="{ buka: navOpen }"
        @click="toggleNav"
        aria-label="Buka menu"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>
    </div>
  </header>
</template>

<style>
/* ===== BASE SAFETY (WAJIB ADA) ===== */
:root {
  --putih: #ffffff;
  --biru: #1a7abf;
  --biru-tua: #0f3d5e;
  --biru-muda: #4aa3df;
  --abu: #eee;
  --abu-terang: #f5f5f5;
  --teks: #333;
  --teks-abu: #777;
  --aksen: #f07b1a;
  --aksen-muda: #ff9a3c;
}

/* ===== HEADER ===== */
header {
  background: var(--putih);
  border-bottom: 3px solid var(--abu);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.07);
}

.header-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 80px;
}

/* ===== LOGO ===== */
.logo {
  display: flex;
  align-items: center;
  gap: 14px;
  text-decoration: none;
}

.nav-header-mobile {
  display: none;
}

.nav-sekolah-info-mobile {
  display: none;
}

.nav-footer-mobile {
  display: none;
}

.logo-icon {
  width: 52px;
  height: 52px;
  min-width: 52px; /* pastikan lingkaran tidak gepeng */
  background: linear-gradient(135deg, var(--biru), var(--biru-tua));
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
  font-weight: 700;
  font-family: 'Poppins', sans-serif;
  box-shadow: 0 2px 12px rgba(26, 122, 191, 0.25);
  flex-shrink: 0;
}

.logo-text .nama {
  font-size: 17px;
  font-weight: 700;
  color: var(--biru-tua);
}

.logo-text .tagline {
  font-size: 11px;
  color: var(--teks-abu);
}

/* ===== NAV DESKTOP ===== */
nav ul {
  list-style: none;
  display: flex;
  align-items: center;
  gap: 6px;
}

nav ul li a {
  text-decoration: none;
  color: var(--teks);
  font-size: 13px;
  padding: 8px 12px;
  border-radius: 8px;
  transition: 0.2s;
}

nav ul li a:hover,
nav ul li a.aktif {
  background: var(--abu-terang);
  color: var(--biru);
}

/* ===== BUTTON ===== */
.btn-ppdb {
  background: linear-gradient(90deg, var(--biru), var(--biru-muda));
  color: white !important;
  border-radius: 25px;
  padding: 8px 18px;
  font-weight: 600;
}

/* ===== HAMBURGER ===== */
.hamburger {
  display: none;
  flex-direction: column;
  gap: 5px;
  background: none;
  border: none;
  cursor: pointer;
}

.hamburger span {
  height: 2px;
  background: var(--biru-tua);
}

/* ===== MOBILE ===== */
@media (max-width: 768px) {
  .hamburger {
    display: flex;
  }

  nav {
    position: fixed;
    top: 0;
    right: -100%;
    width: 280px;
    height: 100vh;
    background: var(--biru-tua);
    transition: 0.3s;
    display: flex;
    flex-direction: column;
  }

  nav.buka {
    right: 0;
  }

  nav ul {
    flex-direction: column;
    padding: 20px;
  }

  nav ul li a {
    color: white;
  }

  .nav-overlay.aktif {
    display: block;
  }

  .nav-overlay {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
  }

  .nav-header-mobile {
    display: flex !important;
    align-items: center;
    justify-content: space-between;
    padding: 24px 20px 20px;
    background: rgba(0, 0, 0, 0.2);
    flex-shrink: 0;
  }
  .nav-header-mobile .nav-logo {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .nav-header-mobile .nav-logo-icon {
    width: 38px;
    height: 38px;
    background: var(--aksen);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: \"Poppins\", sans-serif;
    font-weight: 700;
    font-size: 16px;
    color: var(--biru-tua);
  }
  .nav-header-mobile .nav-logo-text {
    font-size: 13px;
    font-weight: 700;
    color: white;
    line-height: 1.2;
  }
  .nav-header-mobile .nav-logo-sub {
    font-size: 10px;
    color: rgba(255, 255, 255, 0.55);
    font-weight: 400;
  }

  .nav-sekolah-info-mobile {
    display: flex !important;
    padding: 14px 20px;
    background: rgba(255, 255, 255, 0.06);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    gap: 8px;
    font-size: 11.5px;
    color: rgba(255, 255, 255, 0.6);
    align-items: center;
  }

  .nav-footer-mobile {
    display: block !important;
    padding: 16px 20px;
    font-size: 11px;
    color: rgba(255, 255, 255, 0.35);
    text-align: center;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    flex-shrink: 0;
  }
}
</style>
