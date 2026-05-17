<template>
  <div v-if="isLoading" class="flex justify-center py-20 min-h-screen">
    <span class="text-gray-400">Memuat artikel...</span>
  </div>

  <div v-else-if="berita" class="pb-10">
    <!-- ── HERO GAMBAR ── -->
    <div class="relative overflow-hidden bg-gray-900" style="height: 420px; max-height: 55vw">
      <img
        v-if="berita.thumbnail_url && !imageErrors[berita.id]"
        :src="API_URL + berita.thumbnail_url"
        :alt="berita.title"
        class="w-full h-full object-cover opacity-80"
        @error="handleImageError(berita.id)"
      />
      <div
        v-else
        class="w-full h-full flex items-center justify-center bg-gray-800 text-white/20 font-bold text-4xl p-10 text-center"
      >
        {{ berita.title }}
      </div>
      <div
        class="absolute inset-0"
        style="
          background: linear-gradient(
            to top,
            rgba(13, 79, 130, 0.9) 0%,
            rgba(13, 79, 130, 0.3) 60%,
            transparent 100%
          );
        "
      />

      <!-- Breadcrumb + Meta di atas gambar -->
      <div class="absolute bottom-0 left-0 right-0 z-10 max-w-[1200px] mx-auto px-4 md:px-6 pb-7">
        <div class="flex items-center gap-2 text-white/60 text-[12px] mb-3">
          <router-link to="/" class="hover:text-white transition-colors no-underline">Beranda</router-link>
          <font-awesome-icon icon="fa-solid fa-chevron-right" class="text-xs" />
          <a
            href="#"
            class="hover:text-white transition-colors no-underline"
            @click.prevent="$emit('kembali')"
            >Berita</a
          >
          <font-awesome-icon icon="fa-solid fa-chevron-right" class="text-xs" />
          <span class="text-white/80 truncate max-w-[200px]"
            >{{ berita.title.slice(0, 40) }}...</span
          >
        </div>
        <span
          v-if="berita.berita_tags && berita.berita_tags.length > 0"
          class="inline-block text-[11.5px] font-bold text-white px-3.5 py-1.5 rounded-full mb-3 bg-blue-500"
        >
          {{ berita.berita_tags[0].tag.name }}
        </span>
        <h1
          class="font-bold text-white leading-tight max-w-3xl"
          style="font-size: clamp(20px, 3.5vw, 36px); text-shadow: 0 2px 12px rgba(0, 0, 0, 0.25)"
        >
          {{ berita.title }}
        </h1>
      </div>
    </div>

    <!-- ── CONTENT ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-10 md:py-14">
      <div class="flex gap-10 items-start flex-col lg:flex-row">
        <!-- ── Artikel Utama ── -->
        <article class="flex-1 min-w-0 w-full">
          <!-- Meta info bar -->
          <div
            class="flex flex-wrap items-center gap-x-5 gap-y-2 pb-5 mb-6 border-b border-gray-200"
          >
            <div class="flex items-center gap-2 text-[13px] text-gray-500" v-if="berita.author">
              <div
                class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-[12px] text-white shrink-0 bg-blue-600"
              >
                {{
                  berita.author
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                }}
              </div>
              <span class="font-semibold text-ink">{{ berita.author }}</span>
            </div>
            <div class="flex items-center gap-1.5 text-[13px] text-gray-500">
              <font-awesome-icon icon="fa-solid fa-calendar" class="text-sm" />
              {{ formatDate(berita.published_at) }}
            </div>
            <div class="flex items-center gap-1.5 text-[13px] text-gray-500">
              <font-awesome-icon icon="fa-solid fa-eye" class="text-sm" />
              {{ berita.views.toLocaleString() }} dibaca
            </div>
            <div class="ml-auto flex items-center gap-2">
              <button
                v-for="s in shareButtons"
                :key="s.label"
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white transition-all hover:opacity-85 cursor-pointer border-none font-sans"
                :style="{ background: s.color }"
                @click="share(s.action)"
              >
                <font-awesome-icon :icon="s.icon" class="text-sm" />
                <span class="hidden sm:inline">{{ s.label }}</span>
              </button>
              <button
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border cursor-pointer transition-all hover:border-blue-600 hover:text-blue-600 font-sans bg-white text-gray-500"
                @click="copyLink"
              >
                <font-awesome-icon icon="fa-solid fa-link" class="text-sm" />
                <span class="hidden sm:inline">{{ copied ? 'Tersalin!' : 'Salin Link' }}</span>
              </button>
            </div>
          </div>

          <!-- Ringkasan / Lead -->
          <p
            v-if="berita.excerpt"
            class="text-[15px] font-medium text-gray-500 leading-relaxed mb-6 pb-6 border-b italic border-gray-200"
          >
            {{ berita.excerpt }}
          </p>

          <!-- Isi artikel -->
          <div class="artikel-isi text-gray-800 text-justify" v-html="berita.content" />

          <!-- Tags -->
          <div
            class="flex flex-wrap gap-2 mt-8 pt-6 border-t border-gray-200"
            v-if="berita.berita_tags && berita.berita_tags.length > 0"
          >
            <span class="text-[13px] font-semibold text-gray-500 mr-1">🏷️ Tag:</span>
            <span
              v-for="tag in berita.berita_tags"
              :key="tag.tag.id"
              class="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-all hover:bg-blue-600 hover:text-white bg-gray-100 text-gray-600 border border-gray-200"
            >
              #{{ tag.tag.name }}
            </span>
          </div>

          <!-- Share bottom -->
          <div
            class="mt-8 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 bg-gray-50"
          >
            <div>
              <div class="font-bold text-[14px] text-ink mb-0.5">Bagikan artikel ini</div>
              <div class="text-[12.5px] text-gray-500">
                Bantu sebarkan informasi ini kepada yang membutuhkan
              </div>
            </div>
            <div class="flex gap-2">
              <button
                v-for="s in shareButtons"
                :key="s.label"
                class="flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold text-white transition-all hover:opacity-85 cursor-pointer border-none font-sans"
                :style="{ background: s.color }"
                @click="share(s.action)"
              >
                <font-awesome-icon :icon="s.icon" class="text-sm" /> {{ s.label }}
              </button>
            </div>
          </div>
        </article>

        <!-- ── Sidebar ── -->
        <aside class="flex flex-col gap-5 w-full lg:w-[300px] shrink-0">
          <!-- Kembali -->
          <button
            class="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border text-[13px] font-semibold text-blue-600 cursor-pointer transition-all hover:bg-blue-600 hover:text-white border-blue-200 bg-white"
            @click="$emit('kembali')"
          >
            <font-awesome-icon icon="fa-solid fa-arrow-left" class="text-sm" /> Kembali ke Daftar
            Berita
          </button>

          <!-- Info Artikel -->
          <div class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h3 class="font-bold text-[14px] text-ink mb-4">ℹ️ Info Artikel</h3>
            <div class="space-y-3 text-[13px]">
              <div
                class="flex justify-between"
                v-if="berita.berita_tags && berita.berita_tags.length > 0"
              >
                <span class="text-gray-500">Kategori</span>
                <span
                  class="font-semibold text-white px-2.5 py-0.5 rounded-full text-[11px] bg-blue-500"
                >
                  {{ berita.berita_tags[0].tag.name }}
                </span>
              </div>
              <div class="flex justify-between" v-if="berita.author">
                <span class="text-gray-500">Penulis</span>
                <span class="font-semibold text-ink text-right max-w-[160px]">{{
                  berita.author
                }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Tanggal</span>
                <span class="font-semibold text-ink">{{
                  formatDate(berita.published_at)
                }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Dilihat</span>
                <span class="font-semibold text-ink">{{ berita.views.toLocaleString() }}×</span>
              </div>
            </div>
          </div>

          <!-- Berita Terkait -->
          <div
            class="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100"
            v-if="beritaTerkait.length > 0"
          >
            <div class="px-5 py-4 border-b border-gray-200">
              <h3 class="font-bold text-[14px] text-ink">📰 Berita Terkait</h3>
            </div>
            <div>
              <a
                v-for="b in beritaTerkait"
                :key="b.id"
                href="#"
                class="flex gap-3 px-5 py-3.5 border-b last:border-b-0 no-underline text-ink transition-colors hover:bg-gray-50 border-gray-100"
                @click.prevent="$emit('buka-detail', b.slug)"
              >
                <img
                  v-if="b.thumbnail_url && !imageErrors[b.id]"
                  :src="API_URL + b.thumbnail_url"
                  :alt="b.title"
                  class="w-14 h-14 rounded-xl object-cover shrink-0"
                  @error="handleImageError(b.id)"
                />
                <div
                  v-else
                  class="w-14 h-14 rounded-xl bg-blue-50 text-blue-300 flex items-center justify-center font-bold text-xs shrink-0"
                >
                  {{ b.title.charAt(0) }}
                </div>
                <div>
                  <div
                    class="text-[12.5px] font-semibold line-clamp-2 leading-snug hover:text-blue-600 transition-colors"
                  >
                    {{ b.title }}
                  </div>
                  <div class="text-[11px] text-gray-400 mt-1">
                    {{ formatDate(b.published_at) }}
                  </div>
                </div>
              </a>
            </div>
          </div>

          <!-- Berita Terpopuler -->
          <div
            class="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100"
            v-if="beritaPopuler.length > 0"
          >
            <div class="px-5 py-4 border-b border-gray-200">
              <h3 class="font-bold text-[14px] text-ink">🔥 Terpopuler</h3>
            </div>
            <div>
              <a
                v-for="(b, i) in beritaPopuler"
                :key="b.id"
                href="#"
                class="flex gap-3 px-5 py-3.5 border-b last:border-b-0 no-underline text-ink transition-colors hover:bg-gray-50 border-gray-100"
                @click.prevent="$emit('buka-detail', b.slug)"
              >
                <div
                  class="font-extrabold text-[22px] leading-none shrink-0 w-7"
                  :style="i === 0 ? 'color:#f07b1a' : i === 1 ? 'color:#1a7abf' : 'color:#9ca3af'"
                >
                  {{ i + 1 }}
                </div>
                <div>
                  <div class="text-[12.5px] font-semibold line-clamp-2 leading-snug">
                    {{ b.title }}
                  </div>
                  <div class="text-[11px] text-gray-400 mt-1">
                    👁 {{ b.views.toLocaleString() }}
                  </div>
                </div>
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>

  <!-- State: Berita Tidak Ditemukan -->
  <div v-else class="max-w-[1200px] mx-auto px-4 py-32 text-center">
    <div
      class="mb-6 inline-flex items-center justify-center w-24 h-24 rounded-full bg-gray-50 text-gray-300"
    >
      <font-awesome-icon icon="fa-solid fa-newspaper" class="text-4xl" />
    </div>
    <h2 class="text-2xl font-bold text-ink mb-2">Ops! Berita Tidak Ditemukan</h2>
    <p class="text-gray-500 max-w-md mx-auto mb-8">
      Maaf, artikel yang Anda cari tidak dapat ditemukan. Mungkin telah dihapus atau tautan yang
      Anda masukkan salah.
    </p>
    <button
      class="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-600/20 cursor-pointer"
      @click="$emit('kembali')"
    >
      <font-awesome-icon icon="fa-solid fa-arrow-left" />
      Kembali ke Daftar Berita
    </button>
  </div>
</template>

<script setup>
import { API_URL } from '@/config/config';
import { BeritaService } from '@/service/public/berita';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useHead } from '@vueuse/head';
import { onMounted, ref, watch } from 'vue';

const props = defineProps({
  slug: { type: String, required: true },
});

const emit = defineEmits(['kembali', 'buka-detail']);
const sekolahStore = useSekolahStore();

const berita = ref(null);
const isLoading = ref(true);
const copied = ref(false);

const beritaTerkait = ref([]);
const beritaPopuler = ref([]);
const imageErrors = ref({});

const handleImageError = (id) => {
  imageErrors.value[id] = true;
};

const shareButtons = [
  { label: 'Facebook', icon: 'fa-brands fa-facebook', color: '#1877f2', action: 'facebook' },
  { label: 'WhatsApp', icon: 'fa-brands fa-whatsapp', color: '#25d366', action: 'whatsapp' },
  { label: 'Twitter/X ', icon: 'fa-brands fa-x-twitter', color: '#000000', action: 'twitter' },
];

onMounted(() => {
  fetchDetail();
});

watch(
  () => props.slug,
  () => {
    fetchDetail();
  },
);

async function fetchDetail() {
  if (!props.slug) return;
  isLoading.value = true;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  try {
    const res = await BeritaService.getDetail(sekolahStore.uuid, props.slug);
    berita.value = res.data;

    // Set SEO & Social Media Meta Tags
    useHead({
      title: `${berita.value.title} | ${sekolahStore.pageMeta.title}`,
      meta: [
        { name: 'description', content: berita.value.excerpt },
        { property: 'og:title', content: berita.value.title },
        { property: 'og:description', content: berita.value.excerpt },
        { property: 'og:image', content: API_URL + berita.value.thumbnail_url },
        { property: 'og:url', content: window.location.href },
        { property: 'og:type', content: 'article' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: berita.value.title },
        { name: 'twitter:description', content: berita.value.excerpt },
        { name: 'twitter:image', content: API_URL + berita.value.thumbnail_url },
      ],
    });

    // Fetch related sidebars data asynchronously
    fetchSidebars();
  } catch (error) {
    console.error('Error fetching detail berita:', error);
    berita.value = null;
  } finally {
    isLoading.value = false;
  }
}

async function fetchSidebars() {
  try {
    // Ambil Berita Terpopuler
    const resPopuler = await BeritaService.getList(sekolahStore.uuid, {
      limit: 5,
      sort: 'terpopuler',
    });
    // Menyesuaikan pola data yang Mas gunakan (langsung res.data)
    const dataPopuler = resPopuler.data;
    beritaPopuler.value = (dataPopuler?.list || []).filter((b) => b.id !== berita.value?.id);

    // Ambil Berita Terkait (berdasarkan tag pertama)
    if (berita.value?.berita_tags?.length > 0) {
      const firstTag = berita.value.berita_tags[0].tag.name;
      const resTerkait = await BeritaService.getList(sekolahStore.uuid, {
        limit: 5,
        tag: firstTag,
      });
      const dataTerkait = resTerkait.data;
      beritaTerkait.value = (dataTerkait?.list || []).filter((b) => b.id !== berita.value?.id);
    }
  } catch (err) {
    console.error('Gagal memuat sidebar berita:', err);
  }
}

function share(action) {
  const url = encodeURIComponent(window.location.href);
  const title = berita.value?.title || '';
  const excerpt = berita.value?.excerpt || '';
  const schoolName = sekolahStore.pageMeta.title || 'Sekolah';

  // Format pesan khusus untuk WhatsApp (mendukung Bold *)
  const waText = encodeURIComponent(
    `*${title}*\n\n${excerpt}\n\nBaca berita selengkapnya dari ${schoolName} di:\n${window.location.href}`,
  );

  const links = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    whatsapp: `https://api.whatsapp.com/send?text=${waText}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${url}`,
    telegram: `https://t.me/share/url?url=${url}&text=${encodeURIComponent(title)}`,
  };

  window.open(links[action], '_blank', 'width=600,height=400');
}

async function copyLink() {
  const url = window.location.href;

  // Mencoba pakai Clipboard API modern dulu
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(url);
      copied.value = true;
    } catch (err) {
      fallbackCopy(url);
    }
  } else {
    // Kalau API tidak tersedia, pakai cara lama (fallback)
    fallbackCopy(url);
  }

  if (copied.value) {
    setTimeout(() => (copied.value = false), 2000);
  }
}

function fallbackCopy(text) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-9999px';
  textArea.style.top = '0';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    const successful = document.execCommand('copy');
    if (successful) {
      copied.value = true;
    }
  } catch (err) {
    console.error('Gagal menyalin teks: ', err);
  }
  document.body.removeChild(textArea);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
}
</script>

<style scoped>
/* Styling konten artikel, diadaptasi dari Example */
.artikel-isi {
  font-size: 15px;
  line-height: 1.85;
  color: #111e2b;
  text-align: justify;
}
.artikel-isi :deep(p) {
  margin-bottom: 18px;
}
.artikel-isi :deep(h2) {
  font-size: 22px;
  font-weight: 700;
  color: #0d4f82;
  margin: 28px 0 12px;
}
.artikel-isi :deep(h3) {
  font-size: 18px;
  font-weight: 700;
  color: #0d4f82;
  margin: 24px 0 10px;
}
.artikel-isi :deep(ul),
.artikel-isi :deep(ol) {
  margin: 0 0 18px 0;
  padding-left: 0;
  list-style: none;
}
.artikel-isi :deep(ul li),
.artikel-isi :deep(ol li) {
  padding: 6px 0 6px 24px;
  position: relative;
  color: #4a6078;
  font-size: 14.5px;
}
.artikel-isi :deep(ul li::before) {
  content: '';
  position: absolute;
  left: 0;
  top: 15px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #1a7abf;
}
.artikel-isi :deep(ol) {
  counter-reset: ol-counter;
}
.artikel-isi :deep(ol li::before) {
  counter-increment: ol-counter;
  content: counter(ol-counter) '.';
  position: absolute;
  left: 0;
  top: 6px;
  color: #1a7abf;
  font-weight: 700;
  font-size: 14px;
}
.artikel-isi :deep(blockquote) {
  margin: 24px 0;
  padding: 18px 20px 18px 24px;
  background: #f2f6fb;
  border-left: 4px solid #1a7abf;
  border-radius: 0 12px 12px 0;
  font-size: 15px;
  font-style: italic;
  color: #4a6078;
}
.artikel-isi :deep(strong) {
  color: #111e2b;
  font-weight: 700;
}
.artikel-isi :deep(a) {
  color: #1a7abf;
  text-decoration: underline;
}
.artikel-isi :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 16px 0;
}
</style>
