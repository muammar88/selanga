<script setup lang="ts">
import { computed, ref } from 'vue';
import ThemeFooter from './components/ThemeFooter.vue';
import ThemeHeader from './components/ThemeHeader.vue';
import ThemeState from './components/ThemeState.vue';
import {
  contactHrefPhone,
  formatDate,
  getContactData,
  getSchoolLogoUrl,
  plainText,
  publicAssetUrl,
  statsFromLanding,
  whatsappHref,
} from './themeData';
import { useDefaultLandingData } from './useDefaultLandingData';

const { data, isLoading, error, load } = useDefaultLandingData();
const failedImages = ref<Record<string, boolean>>({});

const sekolah = computed(() => data.value?.sekolah);
const meta = computed<Record<string, any>>(() => sekolah.value?.meta ?? {});
const contact = computed(() => getContactData(sekolah.value));
const logoUrl = computed(() => getSchoolLogoUrl(sekolah.value));
const ppdbActive = computed(() => Boolean(data.value?.ppdb?.active));
const stats = computed(() => statsFromLanding(data.value));

const hero = computed(() => ({
  badge: meta.value.hero?.badge || 'Majalah Sekolah',
  prefix: meta.value.hero?.headline_prefix || sekolah.value?.name || 'Sekolah',
  accent: meta.value.hero?.headline_accent || 'Ruang bertumbuh, berkarya, dan berbagi.',
  suffix: meta.value.hero?.headline_suffix || '',
  description:
    sekolah.value?.description ||
    'Temukan kabar, agenda, karya, dan kehidupan sekolah dalam satu ruang informasi.',
}));

const heroImage = computed(() => {
  const customHero = meta.value.hero?.hero_image;
  const galleryImage = data.value?.gallery
    ?.flatMap((album: any) => album.imagePhoto ?? [])
    .find((photo: any) => photo?.file_path)?.file_path;
  return publicAssetUrl(customHero || galleryImage);
});

const quickLinks = computed(() => [
  {
    index: '01',
    title: 'Profil sekolah',
    description: 'Kenali identitas, nilai, dan arah pendidikan sekolah.',
    to: '/profil-sekolah',
  },
  {
    index: '02',
    title: 'Kabar terbaru',
    description: 'Baca catatan kegiatan dan cerita dari warga sekolah.',
    to: '/berita',
  },
  {
    index: '03',
    title: 'Agenda',
    description: 'Pantau jadwal kegiatan yang akan datang.',
    to: '/agenda',
  },
  ...(ppdbActive.value
    ? [
        {
          index: '04',
          title: 'PPDB',
          description: 'Lihat jalur, syarat, dan alur pendaftaran yang sedang aktif.',
          to: '/ppdb',
        },
      ]
    : [
        {
          index: '04',
          title: 'Hubungi sekolah',
          description: 'Temukan alamat dan kanal komunikasi resmi sekolah.',
          to: '/kontak',
        },
      ]),
]);

const news = computed(() => data.value?.berita ?? []);
const featuredNews = computed(() => news.value[0] ?? null);
const newsList = computed(() => news.value.slice(1, 4));
const agenda = computed(() => data.value?.agenda ?? []);
const announcements = computed(() => data.value?.pengumuman ?? []);
const facilities = computed(() => meta.value.facilities ?? []);
const gurus = computed(() => meta.value.gurus ?? []);
const ekskul = computed(() => data.value?.ekstrakurikuler ?? []);
const achievements = computed(() => meta.value.prestasi ?? []);
const testimonials = computed(() => meta.value.testimonials?.data ?? []);

function imageFailed(key: string) {
  failedImages.value[key] = true;
}

function newsHref(item: any) {
  return item?.slug ? `/berita/${encodeURIComponent(item.slug)}` : '/berita';
}

function announcementHref(item: any) {
  return item?.slug
    ? `/pengumuman/${encodeURIComponent(item.slug)}`
    : `/pengumuman/${encodeURIComponent(String(item?.id ?? ''))}`;
}
</script>

<template>
  <div class="default-theme">
    <ThemeHeader :sekolah="sekolah" :ppdb-active="ppdbActive" />

    <main v-if="isLoading">
      <div class="default-shell home-loading" aria-live="polite">
        <span class="default-state__spinner" aria-hidden="true"></span>
        <p>Menyusun edisi sekolah...</p>
      </div>
    </main>

    <main v-else-if="error || !data" class="default-page">
      <div class="default-shell">
        <ThemeState title="Beranda belum dapat dimuat" :message="error" @retry="load" retryable />
      </div>
    </main>

    <template v-else>
      <section class="masthead">
        <div class="default-shell">
          <div class="masthead__line">
            <span>Edisi digital</span>
            <span>{{ formatDate(new Date()) }}</span>
          </div>

          <div class="masthead__grid">
            <div class="masthead__copy">
              <p class="default-kicker">{{ hero.badge }}</p>
              <h1>
                {{ hero.prefix }}
                <em v-if="hero.accent">{{ hero.accent }}</em>
                <span v-if="hero.suffix">{{ hero.suffix }}</span>
              </h1>
              <p class="masthead__description">{{ hero.description }}</p>
              <div class="masthead__actions">
                <router-link to="/berita" class="default-button">Baca kabar sekolah</router-link>
                <router-link to="/profil-sekolah" class="default-button default-button--secondary">
                  Kenali sekolah
                </router-link>
              </div>

              <dl v-if="stats.length" class="school-stats" aria-label="Statistik sekolah">
                <div v-for="stat in stats" :key="stat.label">
                  <dt>{{ stat.label }}</dt>
                  <dd>{{ stat.value }}</dd>
                </div>
              </dl>
            </div>

            <figure class="masthead__visual">
              <div class="masthead__image">
                <img
                  v-if="heroImage && !failedImages.hero"
                  :src="heroImage"
                  :alt="`Aktivitas ${sekolah?.name || 'sekolah'}`"
                  @error="imageFailed('hero')"
                />
                <div v-else class="masthead__fallback">
                  <img v-if="logoUrl" :src="logoUrl" :alt="`Logo ${sekolah?.name || 'sekolah'}`" />
                  <strong>{{ sekolah?.name }}</strong>
                  <span>Ruang belajar yang tumbuh melalui cerita dan karya.</span>
                </div>
              </div>
              <figcaption>
                <span>Dari lingkungan sekolah</span>
                <span>{{ sekolah?.kabupaten_kota || contact.address || 'Sekolah kita' }}</span>
              </figcaption>
            </figure>
          </div>

          <div v-if="announcements.length" class="headline-strip">
            <span class="headline-strip__label">Pengumuman</span>
            <router-link :to="announcementHref(announcements[0])">
              <strong>{{ announcements[0].title }}</strong>
              <span>{{
                announcements[0].date_label || formatDate(announcements[0].created_at)
              }}</span>
            </router-link>
            <router-link to="/pengumuman" class="default-link-arrow">Semua pengumuman</router-link>
          </div>
        </div>
      </section>

      <section class="quick-access" aria-labelledby="quick-access-title">
        <div class="default-shell">
          <div class="quick-access__heading">
            <p class="default-kicker">Akses cepat</p>
            <h2 id="quick-access-title">Mulai dari yang Anda butuhkan.</h2>
          </div>
          <nav class="quick-access__grid" aria-label="Akses cepat beranda">
            <router-link v-for="item in quickLinks" :key="item.to" :to="item.to">
              <span>{{ item.index }}</span>
              <strong>{{ item.title }}</strong>
              <p>{{ item.description }}</p>
              <i aria-hidden="true">→</i>
            </router-link>
          </nav>
        </div>
      </section>

      <section v-if="news.length" class="default-section news-section" aria-labelledby="news-title">
        <div class="default-shell">
          <div class="default-section-heading">
            <div>
              <p class="default-kicker">Kabar sekolah</p>
              <h2 id="news-title">Yang baru dari sekolah.</h2>
            </div>
            <router-link to="/berita" class="default-link-arrow">Lihat semua berita</router-link>
          </div>

          <article v-if="featuredNews" class="lead-story">
            <router-link :to="newsHref(featuredNews)" class="lead-story__image">
              <img
                v-if="featuredNews.thumbnail_url && !failedImages.featuredNews"
                :src="publicAssetUrl(featuredNews.thumbnail_url)"
                :alt="featuredNews.title"
                @error="imageFailed('featuredNews')"
              />
              <div v-else class="default-image-fallback">Dokumentasi berita belum tersedia</div>
            </router-link>
            <div class="lead-story__copy">
              <div class="default-meta">
                <span
                  v-if="featuredNews.berita_tags?.[0]?.tag?.name"
                  class="default-pill default-pill--accent"
                >
                  {{ featuredNews.berita_tags[0].tag.name }}
                </span>
                <span>{{ formatDate(featuredNews.published_at) }}</span>
                <span v-if="featuredNews.author">{{ featuredNews.author }}</span>
              </div>
              <h3>
                <router-link :to="newsHref(featuredNews)">{{ featuredNews.title }}</router-link>
              </h3>
              <p>{{ featuredNews.excerpt || plainText(featuredNews.content).slice(0, 240) }}</p>
              <router-link :to="newsHref(featuredNews)" class="default-link-arrow">
                Baca laporan utama
              </router-link>
            </div>
          </article>

          <div v-if="newsList.length" class="news-list">
            <article v-for="(item, index) in newsList" :key="item.id">
              <span class="news-list__number">0{{ index + 2 }}</span>
              <div>
                <div class="default-meta">
                  <span>{{ formatDate(item.published_at) }}</span>
                  <span v-if="item.berita_tags?.[0]?.tag?.name">
                    {{ item.berita_tags[0].tag.name }}
                  </span>
                </div>
                <h3>
                  <router-link :to="newsHref(item)">{{ item.title }}</router-link>
                </h3>
                <p>{{ item.excerpt || plainText(item.content).slice(0, 150) }}</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section
        v-if="agenda.length || announcements.length"
        class="default-section default-section--surface agenda-section"
        aria-labelledby="agenda-title"
      >
        <div class="default-shell agenda-grid">
          <div>
            <div class="default-section-heading compact-heading">
              <div>
                <p class="default-kicker">Agenda</p>
                <h2 id="agenda-title">Jadwal yang perlu dicatat.</h2>
              </div>
              <router-link to="/agenda" class="default-link-arrow">Kalender lengkap</router-link>
            </div>

            <ol v-if="agenda.length" class="agenda-list">
              <li v-for="item in agenda.slice(0, 4)" :key="item.id">
                <time :datetime="item.start_date">
                  <strong>{{
                    new Date(item.start_date).getDate().toString().padStart(2, '0')
                  }}</strong>
                  <span>{{ formatDate(item.start_date, 'short').split(' ')[1] }}</span>
                </time>
                <div>
                  <h3>{{ item.title }}</h3>
                  <p>{{ item.description || 'Detail agenda tersedia pada kalender sekolah.' }}</p>
                </div>
              </li>
            </ol>
            <p v-else class="quiet-copy">Belum ada agenda aktif yang dipublikasikan.</p>
          </div>

          <aside class="announcement-panel" aria-labelledby="announcement-title">
            <p class="default-kicker">Papan pengumuman</p>
            <h2 id="announcement-title">Informasi resmi sekolah.</h2>
            <div v-if="announcements.length" class="announcement-list">
              <router-link
                v-for="item in announcements.slice(0, 4)"
                :key="item.id"
                :to="announcementHref(item)"
              >
                <span>{{ item.date_label || formatDate(item.created_at) }}</span>
                <strong>{{ item.title }}</strong>
                <p>{{ plainText(item.content).slice(0, 130) }}</p>
              </router-link>
            </div>
            <p v-else class="quiet-copy">Belum ada pengumuman aktif.</p>
            <router-link to="/pengumuman" class="default-link-arrow"
              >Buka semua pengumuman</router-link
            >
          </aside>
        </div>
      </section>

      <section
        v-if="
          facilities.length ||
          gurus.length ||
          ekskul.length ||
          achievements.length ||
          testimonials.length
        "
        class="default-section school-life"
        aria-labelledby="school-life-title"
      >
        <div class="default-shell">
          <div class="default-section-heading">
            <div>
              <p class="default-kicker">Kehidupan sekolah</p>
              <h2 id="school-life-title">Orang, ruang, dan pencapaian.</h2>
            </div>
            <p>Potret kehidupan sekolah dari informasi yang telah dipublikasikan oleh sekolah.</p>
          </div>

          <div v-if="facilities.length" class="facility-grid">
            <figure
              v-for="(item, index) in facilities.slice(0, 4)"
              :key="item.name"
              :class="{ 'facility-grid__wide': index === 0 }"
            >
              <img
                v-if="item.img && !failedImages[`facility-${index}`]"
                :src="publicAssetUrl(item.img)"
                :alt="item.name"
                @error="imageFailed(`facility-${index}`)"
              />
              <div v-else class="default-image-fallback">Foto fasilitas belum tersedia</div>
              <figcaption>{{ item.name }}</figcaption>
            </figure>
          </div>

          <div v-if="gurus.length" class="people-grid">
            <article v-for="(item, index) in gurus.slice(0, 4)" :key="`${item.name}-${index}`">
              <div class="people-grid__portrait">
                <img
                  v-if="item.img && !failedImages[`guru-${index}`]"
                  :src="publicAssetUrl(item.img)"
                  :alt="item.name"
                  @error="imageFailed(`guru-${index}`)"
                />
                <div v-else class="default-image-fallback">{{ item.name?.charAt(0) || 'G' }}</div>
              </div>
              <h3>{{ item.name }}</h3>
              <p>{{ item.role }}</p>
            </article>
          </div>

          <div v-if="ekskul.length || achievements.length" class="life-columns">
            <section v-if="ekskul.length" aria-labelledby="ekskul-title">
              <p class="default-kicker">Pengembangan diri</p>
              <h3 id="ekskul-title">Ekstrakurikuler</h3>
              <ul class="activity-list">
                <li v-for="item in ekskul.slice(0, 6)" :key="item.id">
                  <span>{{ item.name }}</span>
                  <small>{{
                    item.coach || item.schedule || 'Informasi kegiatan tersedia di sekolah'
                  }}</small>
                </li>
              </ul>
              <router-link to="/ekstrakurikuler" class="default-link-arrow"
                >Selengkapnya</router-link
              >
            </section>

            <section v-if="achievements.length" aria-labelledby="achievement-title">
              <p class="default-kicker">Jejak pencapaian</p>
              <h3 id="achievement-title">Prestasi</h3>
              <ul class="achievement-list">
                <li
                  v-for="(item, index) in achievements.slice(0, 5)"
                  :key="`${item.title}-${index}`"
                >
                  <span>{{ item.year || 'Tahun tidak dicantumkan' }}</span>
                  <strong>{{ item.title }}</strong>
                  <p v-if="item.desc">{{ item.desc }}</p>
                </li>
              </ul>
              <router-link to="/prestasi" class="default-link-arrow"
                >Lihat semua prestasi</router-link
              >
            </section>
          </div>

          <div v-if="testimonials.length" class="testimonial-grid">
            <blockquote
              v-for="(item, index) in testimonials.slice(0, 3)"
              :key="`${item.name}-${index}`"
            >
              <p>“{{ item.content }}”</p>
              <footer>
                <strong>{{ item.name }}</strong>
                <span>{{ item.role }}</span>
              </footer>
            </blockquote>
          </div>
        </div>
      </section>

      <section class="contact-band" aria-labelledby="contact-title">
        <div class="default-shell contact-band__grid">
          <div>
            <p class="default-kicker">Kunjungi & hubungi</p>
            <h2 id="contact-title">Pintu sekolah selalu terbuka untuk bertanya.</h2>
          </div>
          <div class="contact-band__details">
            <address v-if="contact.address">{{ contact.address }}</address>
            <div class="contact-band__links">
              <a v-if="contact.phone" :href="contactHrefPhone(contact.phone)">
                {{ contact.phone }}
              </a>
              <a
                v-if="whatsappHref(contact.whatsapp)"
                :href="whatsappHref(contact.whatsapp)"
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
              <a v-if="contact.email" :href="`mailto:${contact.email}`">{{ contact.email }}</a>
            </div>
            <div class="contact-band__actions">
              <router-link to="/kontak" class="default-button">Informasi kontak</router-link>
              <router-link
                v-if="ppdbActive"
                to="/ppdb"
                class="default-button default-button--accent"
              >
                Informasi PPDB
              </router-link>
            </div>
          </div>
        </div>
      </section>
    </template>

    <ThemeFooter :sekolah="sekolah" :ppdb-active="ppdbActive" />
  </div>
</template>

<style scoped>
.home-loading {
  display: flex;
  min-height: 70vh;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: var(--default-muted);
}

.masthead {
  padding: 18px 0 0;
  background: var(--default-surface);
}

.masthead__line {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 10px 0 14px;
  border-top: 4px solid var(--default-primary);
  border-bottom: 1px solid var(--default-line);
  color: var(--default-muted);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.masthead__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(340px, 0.98fr);
  gap: clamp(38px, 6vw, 82px);
  align-items: center;
  padding: clamp(50px, 8vw, 96px) 0 58px;
}

.masthead__copy h1 {
  max-width: 700px;
  margin: 0;
  font-size: clamp(3rem, 7.4vw, 7.2rem);
  line-height: 0.93;
}

.masthead__copy h1 em {
  display: block;
  margin-top: 12px;
  color: var(--default-accent);
  font-size: 0.52em;
  font-style: normal;
  line-height: 1.08;
}

.masthead__copy h1 span {
  display: block;
}

.masthead__description {
  max-width: 620px;
  margin: 24px 0 0;
  color: var(--default-muted);
  font-size: clamp(1rem, 2vw, 1.16rem);
  line-height: 1.75;
}

.masthead__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 28px;
}

.school-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  margin: 42px 0 0;
  border-block: 1px solid var(--default-line);
}

.school-stats div {
  display: flex;
  flex-direction: column-reverse;
  gap: 4px;
  padding: 16px 12px 16px 0;
}

.school-stats div + div {
  padding-left: 16px;
  border-left: 1px solid var(--default-line);
}

.school-stats dt {
  color: var(--default-muted);
  font-size: 0.66rem;
  line-height: 1.3;
}

.school-stats dd {
  margin: 0;
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(1.5rem, 3vw, 2.4rem);
}

.masthead__visual {
  margin: 0;
}

.masthead__image {
  min-height: 560px;
  overflow: hidden;
  border-radius: 2px 2px 34px 2px;
  background: var(--default-primary-soft);
}

.masthead__image > img {
  width: 100%;
  height: 100%;
  min-height: 560px;
  object-fit: cover;
}

.masthead__fallback {
  display: grid;
  min-height: 560px;
  place-items: center;
  align-content: center;
  gap: 16px;
  padding: 40px;
  background:
    radial-gradient(circle at 80% 20%, rgba(154, 79, 50, 0.15), transparent 32%),
    var(--default-primary);
  color: #fff;
  text-align: center;
}

.masthead__fallback img {
  width: 104px;
  height: 104px;
  object-fit: contain;
}

.masthead__fallback strong {
  max-width: 420px;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2.2rem;
}

.masthead__fallback span {
  max-width: 340px;
  color: rgba(255, 255, 255, 0.72);
  line-height: 1.6;
}

.masthead__visual figcaption {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-top: 10px;
  color: var(--default-muted);
  font-size: 0.68rem;
}

.headline-strip {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 24px;
  padding: 16px 0;
  border-top: 1px solid var(--default-line);
  border-bottom: 1px solid var(--default-line);
}

.headline-strip__label {
  color: var(--default-accent);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.headline-strip > a:nth-child(2) {
  display: flex;
  min-width: 0;
  align-items: baseline;
  justify-content: space-between;
  gap: 18px;
  text-decoration: none;
}

.headline-strip strong {
  overflow: hidden;
  color: var(--default-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.headline-strip span {
  color: var(--default-muted);
  font-size: 0.72rem;
}

.quick-access {
  padding: 74px 0;
  background: var(--default-canvas);
}

.quick-access__heading {
  display: grid;
  grid-template-columns: 0.7fr 1.3fr;
  gap: 40px;
  align-items: end;
  margin-bottom: 30px;
}

.quick-access__heading h2 {
  max-width: 760px;
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.8rem);
  line-height: 1;
}

.quick-access__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--default-line);
}

.quick-access__grid a {
  position: relative;
  display: grid;
  min-height: 220px;
  align-content: start;
  gap: 12px;
  padding: 24px 24px 54px 0;
  color: var(--default-text);
  text-decoration: none;
}

.quick-access__grid a + a {
  padding-left: 24px;
  border-left: 1px solid var(--default-line);
}

.quick-access__grid span {
  color: var(--default-accent);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.86rem;
}

.quick-access__grid strong {
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.36rem;
}

.quick-access__grid p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.84rem;
  line-height: 1.65;
}

.quick-access__grid i {
  position: absolute;
  right: 20px;
  bottom: 22px;
  color: var(--default-accent);
  font-size: 1.25rem;
  font-style: normal;
}

.quick-access__grid a:hover strong {
  color: var(--default-accent);
}

.news-section {
  background: var(--default-surface);
}

.lead-story {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
  border: 1px solid var(--default-line);
}

.lead-story__image {
  min-height: 420px;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.lead-story__image img {
  width: 100%;
  height: 100%;
  min-height: 420px;
  object-fit: cover;
  transition: transform 400ms ease;
}

.lead-story:hover .lead-story__image img {
  transform: scale(1.02);
}

.lead-story__copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
  padding: clamp(28px, 5vw, 58px);
}

.lead-story__copy h3 {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.5rem);
  line-height: 1.02;
}

.lead-story__copy h3 a {
  text-decoration: none;
}

.lead-story__copy h3 a:hover {
  color: var(--default-accent);
}

.lead-story__copy > p {
  margin: 0;
  color: var(--default-muted);
  line-height: 1.75;
}

.news-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 24px;
  border-top: 1px solid var(--default-line);
}

.news-list article {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 16px;
  padding: 24px 24px 8px 0;
}

.news-list article + article {
  padding-left: 24px;
  border-left: 1px solid var(--default-line);
}

.news-list__number {
  color: var(--default-accent);
  font-family: Georgia, 'Times New Roman', serif;
}

.news-list h3 {
  margin: 9px 0;
  font-size: 1.42rem;
  line-height: 1.15;
}

.news-list h3 a {
  text-decoration: none;
}

.news-list h3 a:hover {
  color: var(--default-accent);
}

.news-list p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.83rem;
  line-height: 1.6;
}

.compact-heading h2 {
  font-size: clamp(1.8rem, 3vw, 2.8rem);
}

.agenda-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.65fr);
  gap: clamp(32px, 6vw, 78px);
}

.agenda-list {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--default-line);
}

.agenda-list li {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr);
  gap: 22px;
  padding: 20px 0;
  border-bottom: 1px solid var(--default-line);
}

.agenda-list time {
  display: grid;
  align-content: center;
  justify-items: center;
  border-right: 1px solid var(--default-line);
  color: var(--default-accent);
}

.agenda-list time strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2rem;
  line-height: 1;
}

.agenda-list time span {
  font-size: 0.7rem;
  font-weight: 800;
  text-transform: uppercase;
}

.agenda-list h3 {
  margin: 0 0 6px;
  font-size: 1.35rem;
}

.agenda-list p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.84rem;
  line-height: 1.6;
}

.announcement-panel {
  align-self: start;
  padding: 28px;
  border-radius: 28px 2px 2px 2px;
  background: var(--default-primary);
  color: rgba(255, 255, 255, 0.78);
}

.announcement-panel h2,
.announcement-panel .default-kicker {
  color: #fff;
}

.announcement-panel h2 {
  margin: 0 0 22px;
  font-size: 2.1rem;
  line-height: 1.05;
}

.announcement-list {
  display: grid;
  margin-bottom: 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.announcement-list a {
  display: grid;
  gap: 7px;
  padding: 16px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff;
  text-decoration: none;
}

.announcement-list a:hover strong {
  color: #f2c4ad;
}

.announcement-list span {
  color: rgba(255, 255, 255, 0.54);
  font-size: 0.68rem;
}

.announcement-list p {
  margin: 0;
  color: rgba(255, 255, 255, 0.68);
  font-size: 0.78rem;
  line-height: 1.5;
}

.announcement-panel .default-link-arrow {
  color: #fff;
}

.quiet-copy {
  color: var(--default-muted);
  line-height: 1.7;
}

.facility-grid {
  display: grid;
  grid-template-columns: 1.3fr 0.7fr;
  grid-auto-rows: 240px;
  gap: 12px;
  margin-bottom: 52px;
}

.facility-grid figure {
  position: relative;
  margin: 0;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.facility-grid__wide {
  grid-row: span 2;
}

.facility-grid img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.facility-grid figcaption {
  position: absolute;
  right: 12px;
  bottom: 12px;
  left: 12px;
  padding: 8px 10px;
  background: rgba(23, 63, 53, 0.9);
  color: #fff;
  font-size: 0.74rem;
}

.people-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
  margin-bottom: 58px;
}

.people-grid article {
  border-top: 1px solid var(--default-line);
  padding-top: 12px;
}

.people-grid__portrait {
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--default-primary-soft);
}

.people-grid__portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.82);
}

.people-grid h3 {
  margin: 14px 0 4px;
  font-size: 1.25rem;
}

.people-grid p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.78rem;
}

.life-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 56px;
  margin-bottom: 56px;
}

.life-columns h3 {
  margin: 0 0 18px;
  font-size: 2.2rem;
}

.activity-list,
.achievement-list {
  display: grid;
  margin: 0 0 18px;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--default-line);
}

.activity-list li,
.achievement-list li {
  display: grid;
  gap: 4px;
  padding: 14px 0;
  border-bottom: 1px solid var(--default-line);
}

.activity-list span,
.achievement-list strong {
  color: var(--default-primary);
  font-weight: 800;
}

.activity-list small,
.achievement-list span,
.achievement-list p {
  margin: 0;
  color: var(--default-muted);
  font-size: 0.76rem;
  line-height: 1.5;
}

.testimonial-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  background: var(--default-line);
  border: 1px solid var(--default-line);
}

.testimonial-grid blockquote {
  display: flex;
  min-height: 250px;
  flex-direction: column;
  justify-content: space-between;
  margin: 0;
  padding: 28px;
  background: var(--default-surface);
}

.testimonial-grid blockquote > p {
  margin: 0;
  color: var(--default-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.35rem;
  line-height: 1.45;
}

.testimonial-grid footer {
  display: grid;
  gap: 3px;
  margin-top: 24px;
}

.testimonial-grid footer span {
  color: var(--default-muted);
  font-size: 0.74rem;
}

.contact-band {
  padding: 68px 0;
  border-top: 1px solid #34564d;
  background: var(--default-primary);
  color: rgba(255, 255, 255, 0.74);
}

.contact-band .default-kicker {
  color: #e9b69d;
}

.contact-band h2 {
  max-width: 760px;
  margin: 0;
  color: #fff;
  font-size: clamp(2.2rem, 5vw, 4.5rem);
  line-height: 0.98;
}

.contact-band__grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: clamp(34px, 7vw, 90px);
}

.contact-band__details {
  display: grid;
  align-content: center;
  gap: 18px;
}

.contact-band address {
  margin: 0;
  font-style: normal;
  line-height: 1.7;
}

.contact-band__links,
.contact-band__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
}

.contact-band__links a {
  color: #fff;
  font-weight: 700;
  text-decoration: none;
}

.contact-band__links a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.contact-band__actions {
  margin-top: 8px;
}

.contact-band .default-button {
  border-color: #fff;
  background: #fff;
  color: var(--default-primary);
}

.contact-band .default-button--accent {
  border-color: #e8b49b;
  background: #e8b49b;
  color: #372014;
}

@media (max-width: 1000px) {
  .masthead__grid,
  .lead-story,
  .agenda-grid,
  .contact-band__grid {
    grid-template-columns: 1fr;
  }

  .masthead__visual {
    max-width: 760px;
  }

  .quick-access__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .quick-access__grid a:nth-child(3) {
    border-left: 0;
    border-top: 1px solid var(--default-line);
  }

  .quick-access__grid a:nth-child(4) {
    border-top: 1px solid var(--default-line);
  }

  .news-list {
    grid-template-columns: 1fr;
  }

  .news-list article + article {
    padding-left: 0;
    border-top: 1px solid var(--default-line);
    border-left: 0;
  }

  .people-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .testimonial-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .masthead__grid {
    padding: 44px 0 38px;
  }

  .masthead__image,
  .masthead__image > img,
  .masthead__fallback {
    min-height: 420px;
  }

  .school-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .school-stats div:nth-child(3) {
    padding-left: 0;
    border-top: 1px solid var(--default-line);
    border-left: 0;
  }

  .school-stats div:nth-child(4) {
    border-top: 1px solid var(--default-line);
  }

  .headline-strip {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .headline-strip > a:nth-child(2) {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }

  .headline-strip strong {
    white-space: normal;
  }

  .quick-access,
  .default-section {
    padding-block: 46px;
  }

  .quick-access__heading {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .quick-access__grid {
    grid-template-columns: 1fr;
  }

  .quick-access__grid a,
  .quick-access__grid a + a {
    min-height: 164px;
    padding: 20px 0 48px;
    border-top: 1px solid var(--default-line);
    border-left: 0;
  }

  .quick-access__grid i {
    right: 0;
  }

  .lead-story__image,
  .lead-story__image img {
    min-height: 300px;
  }

  .facility-grid {
    grid-template-columns: 1fr;
    grid-auto-rows: 250px;
  }

  .facility-grid__wide {
    grid-row: auto;
  }

  .people-grid,
  .life-columns {
    grid-template-columns: 1fr;
  }

  .people-grid {
    gap: 28px;
  }

  .people-grid__portrait {
    aspect-ratio: 16 / 10;
  }
}

@media (max-width: 460px) {
  .masthead__copy h1 {
    font-size: clamp(2.75rem, 16vw, 4rem);
  }

  .masthead__actions .default-button {
    width: 100%;
  }

  .masthead__image,
  .masthead__image > img,
  .masthead__fallback {
    min-height: 330px;
  }

  .school-stats {
    grid-template-columns: 1fr 1fr;
  }

  .agenda-list li {
    grid-template-columns: 62px minmax(0, 1fr);
    gap: 14px;
  }

  .announcement-panel {
    padding: 22px;
  }
}
</style>
