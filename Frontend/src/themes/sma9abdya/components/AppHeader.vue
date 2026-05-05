<template>
  <!-- NAV OVERLAY -->
  <div class="nav-overlay" :class="{ aktif: navOpen }" @click="closeNav" id="navOverlay"></div>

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
      <nav :class="{ buka: navOpen }" id="mainNav">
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
        id="hamburgerBtn"
        aria-label="Buka menu"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref } from "vue";

const navOpen = ref(false);

const toggleNav = () => {
  navOpen.value = !navOpen.value;
};

const closeNav = () => {
  navOpen.value = false;
};
</script>

<style scoped>
/* All existing styles remain the same */
header {
  background: var(--putih);
  border-bottom: 3px solid var(--abu);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.07);
}
/* ... rest of the styles exactly as before ... */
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
.logo {
  display: flex;
  align-items: center;
  gap: 14px;
  text-decoration: none;
  flex-shrink: 0;
  min-width: 0;
}
.logo-icon {
  width: 52px;
  height: 52px;
  min-width: 52px;
  background: linear-gradient(135deg, var(--biru), var(--biru-tua));
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
  font-weight: 700;
  font-family: \"Poppins\", sans-serif;
  box-shadow: 0 2px 12px rgba(26, 122, 191, 0.25);
  flex-shrink: 0;
}
.logo-text {
  min-width: 0;
}
.logo-text .nama {
  font-family: \"Poppins\", sans-serif;
  font-size: 17px;
  font-weight: 700;
  color: var(--biru-tua);
  line-height: 1.1;
  white-space: nowrap;
}
.logo-text .tagline {
  font-size: 11px;
  color: var(--teks-abu);
  font-weight: 400;
  letter-spacing: 0.3px;
  white-space: nowrap;
}

nav {
  position: static;
  width: auto;
  height: auto;
  background: transparent;
  box-shadow: none;
  overflow: visible;
  display: block;
  flex-direction: unset;
  flex-shrink: 0;
}
nav ul {
  list-style: none;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 2px;
  padding: 0;
  flex: unset;
}
nav ul li {
  list-style: none;
}
nav ul li a {
  text-decoration: none;
  color: var(--teks) !important;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 12px;
  border-radius: 8px;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 0;
  margin-bottom: 0;
  background: transparent;
  white-space: nowrap;
}
nav ul li a:hover,
nav ul li a.aktif {
  background: var(--abu-terang) !important;
  color: var(--biru) !important;
  padding-left: 12px;
}
.btn-ppdb {
  background: linear-gradient(90deg, var(--biru), var(--biru-muda)) !important;
  color: white !important;
  border-radius: 25px !important;
  padding: 8px 18px !important;
  font-weight: 600 !important;
  font-size: 13px !important;
  box-shadow: 0 2px 10px rgba(26, 122, 191, 0.3) !important;
  white-space: nowrap !important;
}
.btn-ppdb:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(26, 122, 191, 0.4) !important;
  background: var(--biru-tua) !important;
  color: white !important;
}

.hamburger {
  display: none;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 40px;
  height: 40px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
  transition: background 0.2s;
}
.hamburger:hover {
  background: var(--abu);
}
.hamburger span {
  display: block;
  height: 2.5px;
  background: var(--biru-tua);
  border-radius: 2px;
  transition: all 0.3s;
  transform-origin: center;
}
.hamburger.buka span:nth-child(1) {
  transform: translateY(7.5px) rotate(45deg);
}
.hamburger.buka span:nth-child(2) {
  opacity: 0;
  transform: scaleX(0);
}
.hamburger.buka span:nth-child(3) {
  transform: translateY(-7.5px) rotate(-45deg);
}

.nav-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 98;
  backdrop-filter: blur(2px);
}
.nav-overlay.aktif {
  display: block;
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

@media (max-width: 768px) {
  .header-inner {
    height: 64px;
    padding: 0 16px;
  }
  .logo-icon {
    width: 44px;
    height: 44px;
    font-size: 18px;
  }
  .logo-text .nama {
    font-size: 15px;
  }
  .logo-text .tagline {
    display: none;
  }
  .hamburger {
    display: flex !important;
  }

  nav {
    position: fixed !important;
    top: 0 !important;
    right: -100% !important;
    width: min(300px, 82vw) !important;
    height: 100vh !important;
    background: var(--biru-tua) !important;
    z-index: 99 !important;
    box-shadow: -8px 0 40px rgba(0, 0, 0, 0.3) !important;
    transition: right 0.38s cubic-bezier(0.77, 0, 0.18, 1) !important;
    overflow-y: auto !important;
    display: flex !important;
    flex-direction: column !important;
  }
  nav.buka {
    right: 0 !important;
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
  .nav-tutup-btn {
    width: 34px;
    height: 34px;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 50%;
    color: white;
    font-size: 16px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
  }
  .nav-tutup-btn:hover {
    background: rgba(255, 255, 255, 0.25);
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

  nav ul {
    flex-direction: column !important;
    gap: 0 !important;
    padding: 12px 16px !important;
    flex: 1 !important;
    align-items: stretch !important;
  }
  nav ul li a {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    padding: 13px 16px !important;
    font-size: 14.5px !important;
    font-weight: 500 !important;
    border-radius: 12px !important;
    color: rgba(255, 255, 255, 0.85) !important;
    background: transparent !important;
    margin-bottom: 4px !important;
    transition: all 0.2s !important;
  }
  nav ul li a:hover {
    background: rgba(255, 255, 255, 0.1) !important;
    color: white !important;
  }
  nav ul li a.aktif {
    background: rgba(240, 123, 26, 0.2) !important;
    color: var(--aksen-muda) !important;
    font-weight: 700 !important;
  }

  .btn-ppdb {
    margin: 4px 0 0 0 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 8px !important;
    background: linear-gradient(90deg, var(--aksen), var(--aksen-muda)) !important;
    color: var(--biru-tua) !important;
    border-radius: 12px !important;
    font-weight: 700 !important;
    font-size: 14px !important;
    padding: 14px 16px !important;
    box-shadow: 0 4px 16px rgba(240, 123, 26, 0.4) !important;
    white-space: normal !important;
  }
  .btn-ppdb:hover {
    transform: translateY(-1px) !important;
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
