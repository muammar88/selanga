<script setup lang="ts">
import { computed } from 'vue';
import PageHero from './components/PageHero.vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import { contactHrefPhone, getContactData, whatsappHref } from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const { data, isLoading, error, load } = useDefaultLandingData();
const sekolah = computed(() => data.value?.sekolah);
const contact = computed(() => getContactData(sekolah.value));
const ppdbActive = computed(() => Boolean(data.value?.ppdb?.active));
const socials = computed(() => (sekolah.value?.sosmed ?? []).filter((item) => item.url));
const mapSource = computed(() => {
  if (contact.value.map_url) return contact.value.map_url;
  if (sekolah.value?.latitude && sekolah.value?.longitude) {
    return `https://maps.google.com/maps?q=${sekolah.value.latitude},${sekolah.value.longitude}&z=15&output=embed`;
  }
  return '';
});
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLoading" class="default-page">
      <div class="default-shell"><ThemeState title="Memuat informasi kontak" loading /></div>
    </main>
    <main v-else-if="error || !data" class="default-page">
      <div class="default-shell">
        <ThemeState title="Kontak belum dapat dimuat" :message="error" @retry="load" retryable />
      </div>
    </main>
    <template v-else>
      <PageHero
        eyebrow="Hubungi kami"
        title="Mari terhubung dengan sekolah."
        section="Kontak"
        description="Gunakan kanal resmi berikut untuk pertanyaan mengenai layanan sekolah, kegiatan, atau pendaftaran."
      />

      <section class="default-page">
        <div class="default-shell contact-layout">
          <article class="contact-primary">
            <p class="default-kicker">Informasi resmi</p>
            <h2>{{ sekolah?.name }}</h2>
            <div class="contact-list">
              <div v-if="contact.address">
                <span>Alamat</span>
                <address>{{ contact.address }}</address>
              </div>
              <div v-if="contact.phone">
                <span>Telepon</span>
                <a :href="contactHrefPhone(contact.phone)">{{ contact.phone }}</a>
              </div>
              <div v-if="contact.whatsapp">
                <span>WhatsApp</span>
                <a :href="whatsappHref(contact.whatsapp)" target="_blank" rel="noopener noreferrer">
                  {{ contact.whatsapp }}
                </a>
              </div>
              <div v-if="contact.email">
                <span>Email</span>
                <a :href="`mailto:${contact.email}`">{{ contact.email }}</a>
              </div>
              <div v-if="contact.hours">
                <span>Jam layanan</span>
                <p>{{ contact.hours }}</p>
              </div>
            </div>

            <div v-if="socials.length" class="contact-socials">
              <p class="default-kicker">Media sosial</p>
              <a
                v-for="item in socials"
                :key="item.name"
                :href="item.url || undefined"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ item.name }}
              </a>
            </div>

            <div
              v-if="!contact.address && !contact.phone && !contact.email && !contact.whatsapp"
              class="default-alert"
            >
              Sekolah belum mencantumkan informasi kontak pada data publik. Silakan hubungi
              pengelola sekolah melalui kanal resmi yang Anda ketahui.
            </div>
          </article>

          <div class="contact-map">
            <iframe
              v-if="mapSource"
              :src="mapSource"
              title="Lokasi sekolah pada peta"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              allowfullscreen
            ></iframe>
            <div v-else class="contact-map__empty">
              <span aria-hidden="true">⌖</span>
              <h3>Peta lokasi belum tersedia</h3>
              <p>Alamat teks tetap dapat digunakan sebagai rujukan kunjungan.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="contact-note">
        <div class="default-shell contact-note__grid">
          <div>
            <p class="default-kicker">Catatan layanan</p>
            <h2>Belum tersedia formulir pesan daring.</h2>
          </div>
          <p>
            Halaman ini hanya menampilkan kanal komunikasi yang benar-benar tersedia. Untuk
            pertanyaan resmi, gunakan telepon, WhatsApp, atau email sekolah agar pesan tercatat pada
            kanal yang dikelola sekolah.
          </p>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.contact-layout {
  display: grid;
  grid-template-columns: minmax(0, 0.86fr) minmax(360px, 1.14fr);
  gap: clamp(32px, 7vw, 84px);
}

.contact-primary h2 {
  margin: 0 0 30px;
  font-size: clamp(2.2rem, 5vw, 4.4rem);
  line-height: 1;
}

.contact-list {
  display: grid;
  border-top: 1px solid var(--default-line);
}

.contact-list > div {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: 20px;
  padding: 18px 0;
  border-bottom: 1px solid var(--default-line);
}

.contact-list span {
  color: var(--default-accent);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.contact-list address,
.contact-list p,
.contact-list a {
  margin: 0;
  color: var(--default-primary);
  font-style: normal;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.contact-list a:hover {
  color: var(--default-accent);
}

.contact-socials {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 26px;
}

.contact-socials .default-kicker {
  width: 100%;
}

.contact-socials a {
  padding: 8px 12px;
  border: 1px solid var(--default-line);
  border-radius: var(--default-radius);
  background: var(--default-surface);
  color: var(--default-primary);
  font-size: 0.76rem;
  font-weight: 700;
  text-decoration: none;
}

.contact-map {
  min-height: 520px;
  overflow: hidden;
  border: 1px solid var(--default-line);
  border-radius: 2px 34px 2px 2px;
  background: var(--default-primary-soft);
}

.contact-map iframe {
  width: 100%;
  height: 100%;
  min-height: 520px;
  border: 0;
}

.contact-map__empty {
  display: grid;
  min-height: 520px;
  place-items: center;
  align-content: center;
  gap: 10px;
  padding: 30px;
  text-align: center;
}

.contact-map__empty span {
  color: var(--default-accent);
  font-size: 3rem;
}

.contact-map__empty h3 {
  margin: 0;
}

.contact-map__empty p {
  max-width: 360px;
  margin: 0;
  color: var(--default-muted);
}

.contact-note {
  padding: 54px 0;
  border-top: 1px solid var(--default-line);
  background: var(--default-surface);
}

.contact-note__grid {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  gap: 64px;
}

.contact-note h2 {
  margin: 0;
  font-size: clamp(1.8rem, 3vw, 2.8rem);
}

.contact-note__grid > p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.8;
}

@media (max-width: 820px) {
  .contact-layout,
  .contact-note__grid {
    grid-template-columns: 1fr;
  }

  .contact-map,
  .contact-map iframe,
  .contact-map__empty {
    min-height: 380px;
  }
}

@media (max-width: 480px) {
  .contact-list > div {
    grid-template-columns: 1fr;
    gap: 5px;
  }
}
</style>
