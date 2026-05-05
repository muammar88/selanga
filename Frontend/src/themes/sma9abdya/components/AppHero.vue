<template>
  <!-- HERO -->
  <div class="hero">
    <div
      class="hero-slides"
      :style="{ transform: `translateX(-${currentSlide * 100}%)` }"
      id="heroSlides"
    >
      <div class="hero-slide" v-for="(slide, index) in slides" :key="index">
        <div class="bg" :style="{ backgroundImage: `url(${slide.image})` }"></div>
        <div class="overlay"></div>
        <div class="hero-content">
          <div class="hero-badge">{{ slide.badge }}</div>
          <h1>{{ slide.title }}</h1>
          <p>{{ slide.description }}</p>
          <div class="hero-btns">
            <button class="btn-hero-utama" @click="handlePrimaryBtn(slide.primaryAction)">
              {{ slide.primaryBtnText }}
            </button>
            <button class="btn-hero-outline" @click="handleSecondaryBtn(slide.secondaryAction)">
              {{ slide.secondaryBtnText }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <button class="hero-arrow kiri" @click="prevSlide">&#8592;</button>
    <button class="hero-arrow kanan" @click="nextSlide">&#8594;</button>
    <div class="hero-dots" id="heroDots">
      <button
        class="dot"
        v-for="(slide, index) in slides"
        :key="index"
        :class="{ aktif: currentSlide === index }"
        @click="goToSlide(index)"
      ></button>
    </div>
  </div>
</template>

<script setup lang="ts" name="AppHero">
import { ref } from "vue";

const currentSlide = ref(0);

const slides = [
  {
    image: "https://picsum.photos/seed/school1/1400/600",
    badge: "🏆 Akreditasi A — Unggul",
    title: "Sekolah Terbaik di Selanga, Aceh",
    description:
      "Mewujudkan generasi berakhlak mulia, berprestasi tinggi, dan siap menghadapi tantangan global.",
    primaryBtnText: "Daftar PPDB 2025",
    secondaryBtnText: "Profil Sekolah",
    primaryAction: "ppdb",
    secondaryAction: "profile",
  },
  {
    image: "https://picsum.photos/seed/classroom/1400/600",
    badge: "📚 Prestasi Akademik 2024",
    title: "Juara Olimpiade Sains Nasional Tingkat Provinsi",
    description:
      "Siswa-siswi kami meraih medali emas di bidang Matematika, Fisika, dan Biologi tingkat nasional.",
    primaryBtnText: "Lihat Prestasi",
    secondaryBtnText: "Baca Berita",
    primaryAction: "prestasi",
    secondaryAction: "berita",
  },
  {
    image: "https://picsum.photos/seed/students/1400/600",
    badge: "🎓 Ekskul & Kegiatan",
    title: "Ekstrakurikuler Beragam untuk Potensi Terbaik",
    description:
      "Lebih dari 20 kegiatan ekskul, dari robotika hingga seni budaya, tersedia untuk mengembangkan bakatmu.",
    primaryBtnText: "Lihat Galeri",
    secondaryBtnText: "Agenda Sekolah",
    primaryAction: "gallery",
    secondaryAction: "agenda",
  },
];

const nextSlide = () => {
  currentSlide.value = (currentSlide.value + 1) % slides.length;
};

const prevSlide = () => {
  currentSlide.value = (currentSlide.value - 1 + slides.length) % slides.length;
};

const goToSlide = (index: number) => {
  currentSlide.value = index;
};

const handlePrimaryBtn = (action: string) => {
  if (action === "ppdb") {
    window.alert("Redirect to PPDB");
  } else if (action === "prestasi") {
    document.getElementById("prestasi")?.scrollIntoView({ behavior: "smooth" });
  } else if (action === "gallery") {
    document.getElementById("gallery")?.scrollIntoView({ behavior: "smooth" });
  }
};

const handleSecondaryBtn = (action: string) => {
  if (action === "profile") {
    window.alert("Redirect to Profile");
  } else if (action === "berita") {
    document.getElementById("berita")?.scrollIntoView({ behavior: "smooth" });
  } else if (action === "agenda") {
    document.getElementById("agenda")?.scrollIntoView({ behavior: "smooth" });
  }
};
</script>

<style scoped>
.hero {
  position: relative;
  height: 520px;
  overflow: hidden;
}
.hero-slides {
  display: flex;
  height: 100%;
  transition: transform 0.7s cubic-bezier(0.77, 0, 0.18, 1);
}
.hero-slide {
  min-width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  align-items: center;
}
.hero-slide .bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
}
.hero-slide .overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(13, 79, 130, 0.85) 0%,
    rgba(13, 79, 130, 0.45) 60%,
    transparent 100%
  );
}
.hero-content {
  position: relative;
  z-index: 2;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 48px;
  width: 100%;
}
.hero-badge {
  display: inline-block;
  background: var(--aksen);
  color: var(--biru-tua);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  padding: 5px 14px;
  border-radius: 20px;
  margin-bottom: 16px;
}
.hero-content h1 {
  font-family: \"Poppins\", sans-serif;
  font-size: 48px;
  color: white;
  line-height: 1.15;
  max-width: 560px;
  margin-bottom: 16px;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.2);
}
.hero-content p {
  color: rgba(255, 255, 255, 0.85);
  font-size: 16px;
  max-width: 440px;
  margin-bottom: 28px;
  line-height: 1.7;
}
.hero-btns {
  display: flex;
  gap: 12px;
}
.btn-hero-utama {
  background: var(--aksen);
  color: var(--biru-tua);
  padding: 13px 28px;
  border-radius: 30px;
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.25s;
  box-shadow: 0 3px 14px rgba(240, 123, 26, 0.4);
  border: none;
  cursor: pointer;
  font-family: \"Poppins\", sans-serif;
}
.btn-hero-utama:hover {
  background: var(--aksen-muda);
  transform: translateY(-2px);
}
.btn-hero-outline {
  border: 2px solid rgba(255, 255, 255, 0.6);
  color: white;
  padding: 13px 28px;
  border-radius: 30px;
  font-weight: 600;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.25s;
  background: transparent;
  cursor: pointer;
  font-family: \"Poppins\", sans-serif;
}
.btn-hero-outline:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: white;
}
.hero-dots {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 10;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}
.dot.aktif {
  background: var(--aksen);
  width: 24px;
  border-radius: 4px;
}
.hero-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.15);
  border: none;
  color: white;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  font-size: 18px;
  cursor: pointer;
  z-index: 10;
  transition: background 0.2s;
  backdrop-filter: blur(4px);
}
.hero-arrow:hover {
  background: rgba(255, 255, 255, 0.3);
}
.hero-arrow.kiri {
  left: 24px;
}
.hero-arrow.kanan {
  right: 24px;
}

@media (max-width: 768px) {
  .hero {
    height: auto;
  }
  .hero-slide {
    min-height: calc(100svh - 64px);
    padding: 40px 0 60px;
    align-items: center;
  }
  .hero-content {
    padding: 0 20px;
  }
  .hero-slide .overlay {
    background: linear-gradient(160deg, rgba(13, 79, 130, 0.7) 0%, rgba(13, 79, 130, 0.92) 100%);
  }
  .hero-content h1 {
    font-size: 26px;
    max-width: 100%;
    margin-bottom: 12px;
  }
  .hero-content p {
    font-size: 13.5px;
    max-width: 100%;
    margin-bottom: 20px;
  }
  .hero-btns {
    flex-wrap: wrap;
    gap: 10px;
  }
  .btn-hero-utama,
  .btn-hero-outline {
    padding: 11px 22px;
    font-size: 13px;
  }
  .hero-arrow {
    display: none;
  }
}

@media (max-width: 480px) {
  .hero-slide {
    min-height: 88svh;
    padding: 32px 0 56px;
  }
  .hero-content h1 {
    font-size: 22px;
  }
  .hero-badge {
    font-size: 10px;
    padding: 4px 10px;
  }
}
</style>
