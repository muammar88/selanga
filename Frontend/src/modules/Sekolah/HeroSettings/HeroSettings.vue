<script setup lang="ts">
import { IconPhoto, IconSchool, IconList, IconLoader2, IconInfoCircle, IconBulb } from '@tabler/icons-vue';

import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { pengaturanUmumService } from '@/service/sekolah/pengaturan_umum';
import { onMounted, ref, watch } from 'vue';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const API_URL = import.meta.env.VITE_API_URL;

const isLoading = ref(false);
const isSaving = ref(false);

const form = ref({
  badge: '',
  headline_prefix: '',
  headline_accent: '',
  headline_suffix: '',
  subheadline: '',
  hero_image: '',
});

// Image upload
const heroImageFile = ref<File | null>(null);
const heroImagePreview = ref<string | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const isImageError = ref(false);

watch(() => form.value.hero_image, () => {
  isImageError.value = false;
});

const fetchData = async () => {
  isLoading.value = true;
  try {
    const res = await pengaturanUmumService.get();
    const data = res?.data ?? {};
    const hero = data.meta?.hero ?? {};
    form.value = {
      badge: hero.badge ?? '',
      headline_prefix: hero.headline_prefix ?? '',
      headline_accent: hero.headline_accent ?? '',
      headline_suffix: hero.headline_suffix ?? '',
      subheadline: data.description ?? hero.subheadline ?? '',
      hero_image: hero.hero_image ?? '',
    };
  } catch {
    displayNotification('Gagal memuat pengaturan hero', 'error');
  } finally {
    isLoading.value = false;
  }
};

const onImageChange = (e: Event) => {
  const file = (e.target as HTMLInputElement)?.files?.[0];
  if (!file) return;
  heroImageFile.value = file;
  heroImagePreview.value = URL.createObjectURL(file);
  isImageError.value = false;
};

const handleSubmit = async () => {
  isSaving.value = true;
  try {
    let heroImageUrl = form.value.hero_image;

    // Upload gambar jika ada file baru
    if (heroImageFile.value) {
      const uploadRes = await pengaturanUmumService.uploadHero(heroImageFile.value);
      heroImageUrl = uploadRes.url;
    }

    const heroPayload = {
      badge: form.value.badge,
      headline_prefix: form.value.headline_prefix,
      headline_accent: form.value.headline_accent,
      headline_suffix: form.value.headline_suffix,
      subheadline: form.value.subheadline,
      hero_image: heroImageUrl,
    };

    await pengaturanUmumService.updateMeta({ hero: heroPayload });
    form.value.hero_image = heroImageUrl;
    heroImageFile.value = null;
    heroImagePreview.value = null;
    displayNotification('Pengaturan hero berhasil disimpan', 'success');
  } catch {
    displayNotification('Gagal menyimpan pengaturan hero', 'error');
  } finally {
    isSaving.value = false;
  }
};

const heroImageDisplayUrl = () => {
  if (heroImagePreview.value) return heroImagePreview.value;
  if (!form.value.hero_image) return null;
  if (form.value.hero_image.startsWith('/public/')) return `${API_URL}${form.value.hero_image}`;
  return form.value.hero_image;
};

onMounted(fetchData);
</script>

<template>
  <div class="px-8 py-6">
    <!-- Header -->
    <div class="mb-8">
      <h1
        class="text-3xl text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold"
      >
        Hero Settings
      </h1>
      <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
        Konfigurasi tampilan area hero di halaman landing page
      </p>
    </div>

    <div v-if="isLoading" class="flex justify-center py-20">
      <LoadingSpinner />
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Form Column -->
      <div class="lg:col-span-2 space-y-5">
        <!-- Hero Image -->
        <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h2 class="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <span
              class="w-6 h-6 bg-purple-50 text-purple-600 rounded-md flex items-center justify-center text-xs"
            >
              <IconPhoto />
            </span>
            Gambar Hero
          </h2>
          <!-- Preview -->
          <div
            class="w-full aspect-video rounded-xl overflow-hidden bg-gray-100 mb-4 relative group cursor-pointer border-2 border-dashed border-gray-200 hover:border-blue-400 transition"
            @click="fileInputRef?.click()"
          >
            <img
              v-if="heroImageDisplayUrl() && !isImageError"
              :src="heroImageDisplayUrl()!"
              class="w-full h-full object-cover"
              alt="Hero Preview"
              @error="isImageError = true"
            />
            <div
              v-else-if="heroImageDisplayUrl() && isImageError"
              class="absolute inset-0 flex flex-col items-center justify-center bg-blue-50 text-blue-500"
            >
              <IconPhoto class="text-3xl mb-2 opacity-50" />
              <span class="text-xs font-semibold">Image Not Found</span>
            </div>
            <div
              v-else
              class="absolute inset-0 flex flex-col items-center justify-center text-gray-400"
            >
              <IconPhoto class="text-3xl mb-2" />
              <span class="text-xs">Klik untuk upload gambar hero</span>
            </div>
            <div
              class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center"
            >
              <span class="text-white text-sm font-semibold">Ganti Gambar</span>
            </div>
          </div>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/*"
            class="hidden"
            @change="onImageChange"
          />
          <div class="space-y-1">
            <label class="block text-xs font-semibold text-gray-600"
              >Atau masukkan URL gambar</label
            >
            <input
              v-model="form.hero_image"
              type="text"
              placeholder="https://example.com/hero.jpg"
              class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
            />
          </div>
        </div>

        <!-- Deskripsi Umum Sekolah -->
        <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h2 class="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <span
              class="w-6 h-6 bg-blue-50 text-blue-600 rounded-md flex items-center justify-center text-xs"
            >
              <IconSchool />
            </span>
            Deskripsi Umum Sekolah
          </h2>
          <div class="space-y-4">
            <div>
              <textarea
                v-model="form.subheadline"
                placeholder="Tuliskan deskripsi umum sekolah yang akan muncul di bagian hero..."
                class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                rows="3"
              ></textarea>
              <p class="text-[11px] text-gray-400 mt-2 italic font-medium">
                *Catatan: Deskripsi ini juga akan muncul sebagai deskripsi utama sekolah di
                Pengaturan Umum.
              </p>
            </div>
          </div>
        </div>

        <!-- Badge & Headline -->
        <div class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <h2 class="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <span
              class="w-6 h-6 bg-blue-50 text-blue-600 rounded-md flex items-center justify-center text-xs"
            >
              <IconList />
            </span>
            Badge & Headline
          </h2>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1">Badge Text</label>
              <input
                v-model="form.badge"
                type="text"
                placeholder="Contoh: Sekolah Terbaik 2025"
                class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
              />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1"
                  >Headline Prefix</label
                >
                <input
                  v-model="form.headline_prefix"
                  type="text"
                  placeholder="Selamat Datang di"
                  class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1"
                  >Headline Accent <span class="text-orange-500">(warna)</span></label
                >
                <input
                  v-model="form.headline_accent"
                  type="text"
                  placeholder="SMAN 9 Abdya"
                  class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1"
                  >Headline Suffix</label
                >
                <input
                  v-model="form.headline_suffix"
                  type="text"
                  placeholder="(opsional)"
                  class="w-full rounded-xl border border-gray-200 py-2.5 px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Save Button -->
        <button
          @click="handleSubmit"
          :disabled="isSaving"
          class="w-full py-3 bg-[#0f2155] text-white font-bold rounded-xl hover:bg-[#1a3478] transition-all shadow-md disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <IconLoader2 v-if="isSaving" class="animate-spin animate-" />
          {{ isSaving ? 'Menyimpan...' : 'Simpan Pengaturan Hero' }}
        </button>
      </div>

      <!-- Preview Sidebar -->
      <div class="space-y-6">
        <div class="sticky top-6">
          <div
            class="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden transition-all duration-500"
          >
            <div
              class="p-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50"
            >
              <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest"
                >Live Preview</span
              >
              <div class="flex gap-1.5">
                <div class="w-2 h-2 rounded-full bg-red-300"></div>
                <div class="w-2 h-2 rounded-full bg-amber-300"></div>
                <div class="w-2 h-2 rounded-full bg-emerald-300"></div>
              </div>
            </div>

            <!-- Hero Simulation Card -->
            <div class="relative group aspect-video flex items-center px-6 overflow-hidden">
              <!-- Background Image with Overlay -->
              <div class="absolute inset-0 z-0">
                <img
                  v-if="heroImageDisplayUrl() && !isImageError"
                  :src="heroImageDisplayUrl()!"
                  class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  alt="Hero BG"
                  @error="isImageError = true"
                />
                <div
                  v-else-if="heroImageDisplayUrl() && isImageError"
                  class="w-full h-full flex flex-col items-center justify-center bg-slate-800 text-blue-400"
                >
                  <IconPhoto class="text-4xl mb-2 opacity-50" />
                  <span class="text-sm font-semibold tracking-wide">Image Not Found</span>
                </div>
                <div
                  v-else
                  class="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900"
                ></div>
                <!-- Overlay -->
                <div
                  class="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent"
                ></div>
              </div>

              <!-- Content Simulation -->
              <div class="relative z-10 w-full">
                <div
                  v-if="form.badge"
                  class="inline-flex items-center gap-2 bg-blue-500/20 backdrop-blur-md border border-blue-400/30 text-blue-100 text-[10px] font-bold px-3 py-1 rounded-full mb-4 animate-bounce-slow"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
                  {{ form.badge }}
                </div>

                <h1 class="text-white font-black text-2xl leading-tight mb-3">
                  <span class="block opacity-90">{{
                    form.headline_prefix || 'Selamat Datang'
                  }}</span>
                  <span class="text-blue-400 drop-shadow-[0_0_15px_rgba(96,165,250,0.5)]">
                    {{ form.headline_accent || 'Nama Sekolah' }}
                  </span>
                  <span class="block opacity-90 text-lg">{{ form.headline_suffix }}</span>
                </h1>

                <p class="text-gray-300 text-[11px] leading-relaxed mb-6 max-w-[80%] line-clamp-3">
                  {{
                    form.subheadline ||
                    'Mewujudkan visi pendidikan masa depan dengan teknologi dan akhlak mulia.'
                  }}
                </p>
              </div>

              <!-- Decor elements -->
              <div
                class="absolute bottom-4 right-4 w-12 h-12 border-r-2 border-b-2 border-white/20 rounded-br-xl"
              ></div>
              <div
                class="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-white/20 rounded-tr-lg"
              ></div>
            </div>

            <div class="p-4 bg-slate-50 border-t border-gray-100">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-blue-100 rounded-lg">
                  <IconInfoCircle class="text-blue-600 text-xs" />
                </div>
                <p class="text-[10px] text-slate-500 leading-tight">
                  Tampilan di atas adalah simulasi area hero. Hasil akhir mungkin sedikit berbeda
                  tergantung resolusi layar pengunjung.
                </p>
              </div>
            </div>
          </div>

          <!-- Tips Card -->
          <div class="mt-6 bg-gradient-to-br from-indigo-600 to-blue-700 p-5 rounded-3xl shadow-lg">
            <div class="flex items-center gap-2 mb-3">
              <IconBulb class="text-yellow-300" />
              <p class="text-xs font-black text-white uppercase tracking-wider">Tips Menarik</p>
            </div>
            <ul class="space-y-2">
              <li class="flex items-start gap-2 text-[11px] text-indigo-50">
                <span class="text-yellow-300">•</span>
                <span>Gunakan <strong>Headline Accent</strong> untuk nama sekolah Anda.</span>
              </li>
              <li class="flex items-start gap-2 text-[11px] text-indigo-50">
                <span class="text-yellow-300">•</span>
                <span>Upload gambar landscape dengan rasio 16:9 agar terlihat maksimal.</span>
              </li>
              <li class="flex items-start gap-2 text-[11px] text-indigo-50">
                <span class="text-yellow-300">•</span>
                <span>Pastikan URL tombol utama mengarah ke halaman pendaftaran (PPDB).</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      @close="hideNotification"
    />
  </div>
</template>
