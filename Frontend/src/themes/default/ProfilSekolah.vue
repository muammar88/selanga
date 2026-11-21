<script setup lang="ts">
import { computed, ref } from 'vue';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { getContactData, getSchoolLogoUrl, publicAssetUrl, statsFromLanding } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const { data, isLoading, error, load } = useDefaultLandingData();
const logoFailed = ref(false);
const imageErrors = ref<Record<number, boolean>>({});
const sekolah = computed(() => data.value?.sekolah);
const contact = computed(() => getContactData(sekolah.value));
const logoUrl = computed(() => getSchoolLogoUrl(sekolah.value));
const facilities = computed(() => sekolah.value?.meta?.facilities ?? []);
const stats = computed(() => statsFromLanding(data.value));
const ppdbActive = computed(() => Boolean(data.value?.ppdb?.active));
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLoading" class="default-page">
      <div class="default-shell">
        <ThemeState title="Memuat profil sekolah" loading />
      </div>
    </main>
    <main v-else-if="error || !data" class="default-page">
      <div class="default-shell">
        <ThemeState title="Profil belum dapat dimuat" :message="error" @retry="load" retryable />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Tentang kami"
        :title="`Mengenal ${sekolah?.name || 'sekolah'}.`"
        section="Profil sekolah"
        description="Identitas, arah pendidikan, dan informasi resmi sekolah dalam satu profil yang dapat ditelusuri."
      >
        <template #actions>
          <router-link to="/visi-misi-tujuan" class="default-button"
            >Visi, misi & tujuan</router-link
          >
          <router-link to="/kontak" class="default-button default-button--secondary">
            Hubungi sekolah
          </router-link>
        </template>
      </PageHero>

      <section class="default-page profile-intro">
        <div class="default-shell profile-intro__grid">
          <aside class="profile-identity">
            <div class="profile-identity__logo">
              <img
                v-if="logoUrl && !logoFailed"
                :src="logoUrl"
                :alt="`Logo ${sekolah?.name || 'sekolah'}`"
                @error="logoFailed = true"
              />
              <span v-else>{{ sekolah?.name?.charAt(0) || 'S' }}</span>
            </div>
            <h2>{{ sekolah?.name }}</h2>
            <p v-if="sekolah?.tagline">{{ sekolah.tagline }}</p>
            <dl>
              <div v-if="sekolah?.kabupaten_kota">
                <dt>Kabupaten / kota</dt>
                <dd>{{ sekolah.kabupaten_kota }}</dd>
              </div>
              <div v-if="contact.address">
                <dt>Alamat</dt>
                <dd>{{ contact.address }}</dd>
              </div>
              <div v-if="contact.hours">
                <dt>Jam layanan</dt>
                <dd>{{ contact.hours }}</dd>
              </div>
            </dl>
          </aside>

          <article class="profile-story">
            <p class="default-kicker">Profil singkat</p>
            <h2>Tempat pengetahuan, karakter, dan kebersamaan bertemu.</h2>
            <p v-if="sekolah?.description" class="profile-story__description">
              {{ sekolah.description }}
            </p>
            <div v-else class="default-alert">
              Deskripsi sekolah belum diisi. Silakan gunakan informasi kontak resmi untuk mengenal
              sekolah lebih lanjut.
            </div>

            <div v-if="stats.length" class="profile-stats">
              <div v-for="item in stats" :key="item.label">
                <strong>{{ item.value }}</strong>
                <span>{{ item.label }}</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section v-if="facilities.length" class="default-section default-section--surface">
        <div class="default-shell">
          <div class="default-section-heading">
            <div>
              <p class="default-kicker">Ruang belajar</p>
              <h2>Fasilitas yang tercatat.</h2>
            </div>
            <p>Informasi berikut berasal dari data profil sekolah yang dipublikasikan.</p>
          </div>
          <div class="profile-facilities">
            <figure v-for="(item, index) in facilities" :key="`${item.name}-${index}`">
              <div class="profile-facilities__image">
                <img
                  v-if="item.img && !imageErrors[index]"
                  :src="publicAssetUrl(item.img)"
                  :alt="item.name"
                  @error="imageErrors[index] = true"
                />
                <div v-else class="default-image-fallback">Foto belum tersedia</div>
              </div>
              <figcaption>{{ item.name }}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section class="profile-contact">
        <div class="default-shell profile-contact__grid">
          <div>
            <p class="default-kicker">Kunjungan & komunikasi</p>
            <h2>Ingin mengenal sekolah lebih dekat?</h2>
          </div>
          <div>
            <p>
              {{ contact.address || 'Alamat sekolah belum dicantumkan pada data publik.' }}
            </p>
            <router-link to="/kontak" class="default-button">Buka halaman kontak</router-link>
          </div>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.profile-intro__grid {
  display: grid;
  grid-template-columns: minmax(260px, 0.34fr) minmax(0, 0.66fr);
  gap: clamp(38px, 7vw, 90px);
}

.profile-identity {
  align-self: start;
  padding: 28px;
  border-top: 4px solid var(--default-primary);
  background: var(--default-surface);
}

.profile-identity__logo {
  display: grid;
  width: 132px;
  height: 132px;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--default-line);
  border-radius: 50%;
  background: var(--default-canvas);
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 3.5rem;
}

.profile-identity__logo img {
  width: 100%;
  height: 100%;
  padding: 16px;
  object-fit: contain;
}

.profile-identity h2 {
  margin: 22px 0 8px;
  font-size: 1.8rem;
}

.profile-identity > p {
  margin: 0 0 24px;
  color: var(--default-muted);
  line-height: 1.6;
}

.profile-identity dl {
  display: grid;
  gap: 14px;
  margin: 0;
  padding-top: 20px;
  border-top: 1px solid var(--default-line);
}

.profile-identity dt {
  color: var(--default-accent);
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.profile-identity dd {
  margin: 4px 0 0;
  color: var(--default-muted);
  font-size: 0.82rem;
  line-height: 1.55;
}

.profile-story h2 {
  max-width: 760px;
  margin: 0;
  font-size: clamp(2.2rem, 5vw, 4.7rem);
  line-height: 1;
}

.profile-story__description {
  margin: 28px 0 0;
  color: var(--default-muted);
  font-size: 1rem;
  line-height: 1.85;
  white-space: pre-line;
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 42px;
  border-block: 1px solid var(--default-line);
}

.profile-stats div {
  display: grid;
  gap: 4px;
  padding: 18px 14px 18px 0;
}

.profile-stats div + div {
  padding-left: 14px;
  border-left: 1px solid var(--default-line);
}

.profile-stats strong {
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2rem;
}

.profile-stats span {
  color: var(--default-muted);
  font-size: 0.68rem;
}

.profile-facilities {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.profile-facilities figure {
  margin: 0;
}

.profile-facilities__image {
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.profile-facilities img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-facilities figcaption {
  padding: 10px 0;
  color: var(--default-primary);
  font-weight: 800;
}

.profile-contact {
  padding: 60px 0;
  border-top: 1px solid var(--default-line);
  background: var(--default-accent-soft);
}

.profile-contact__grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 60px;
  align-items: center;
}

.profile-contact h2 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.7rem);
}

.profile-contact__grid > div:last-child {
  display: grid;
  gap: 20px;
}

.profile-contact p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.7;
}

@media (max-width: 850px) {
  .profile-intro__grid,
  .profile-contact__grid {
    grid-template-columns: 1fr;
  }

  .profile-facilities {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .profile-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profile-stats div:nth-child(3) {
    border-top: 1px solid var(--default-line);
    border-left: 0;
    padding-left: 0;
  }

  .profile-stats div:nth-child(4) {
    border-top: 1px solid var(--default-line);
  }

  .profile-facilities {
    grid-template-columns: 1fr;
  }
}
</style>
