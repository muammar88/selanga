<script setup lang="ts">
import DynamicListField from '@/components/Form/DynamicListField.vue';
import InputCheckbox from '@/components/Form/InputCheckbox.vue';
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import Notification from '@/components/Modal/Notification.vue';
import type { TabItem } from '@/components/Modal/TabFormModal.vue';
import TabFormModal from '@/components/Modal/TabFormModal.vue';
import { useNotification } from '@/composables/useNotification';
import { API_URL } from '@/config/config';
import { sekolahService } from '@/service/administrator/sekolah';
import type {
  SekolahMeta,
  SekolahMetaEkskul,
  SekolahMetaFacility,
  SekolahMetaGuru,
  SekolahMetaPrestasi,
  SekolahMetaSosmed,
  SekolahMetaStat,
  SekolahMetaTestimonial,
} from '@/stores/sekolahStore';
import { computed, ref, watch } from 'vue';

// Props & emits
const props = defineProps<{
  show: boolean;
  sekolah: { id: number; name: string } | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'saved'): void;
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

// Tab config
const tabs: TabItem[] = [
  { id: 'hero', label: 'Hero', icon: 'fa-solid fa-house' },
  { id: 'stats', label: 'Statistik', icon: 'fa-solid fa-chart-bar' },
  { id: 'about', label: 'Tentang', icon: 'fa-solid fa-circle-info' },
  { id: 'gurus', label: 'Guru', icon: 'fa-solid fa-chalkboard-user' },
  { id: 'facilities', label: 'Fasilitas', icon: 'fa-solid fa-school' },
  { id: 'testimonials', label: 'Testimoni', icon: 'fa-solid fa-comments' },
  { id: 'contact', label: 'Kontak', icon: 'fa-solid fa-phone' },
  { id: 'footer', label: 'Footer & Sosmed', icon: 'fa-solid fa-link' },
  { id: 'prestasi', label: 'Prestasi', icon: 'fa-solid fa-trophy' },
  { id: 'ekskul', label: 'Ekskul', icon: 'fa-solid fa-basketball' },
  { id: 'custom_fields', label: 'Custom Fields', icon: 'fa-solid fa-sliders' },
];

const activeTab = ref('hero');
const isLoading = ref(false);
const isSaving = ref(false);
const heroImageFile = ref<File | null>(null); // file pending (belum diupload)
const heroImageInputRef = ref<HTMLInputElement | null>(null);

// Preview logic:
// - Jika ada file pending (baru dipilih) → tampilkan blob URL lokal
// - Jika hero_image adalah path /public/ → prefix API_URL
// - Jika hero_image adalah URL eksternal → gunakan langsung
const heroImagePreviewUrl = computed(() => {
  if (heroImageFile.value) return URL.createObjectURL(heroImageFile.value);
  if (!hero.value.hero_image) return null;
  if (hero.value.hero_image.startsWith('/public/')) return `${API_URL}${hero.value.hero_image}`;
  return hero.value.hero_image;
});

// URL yang ditampilkan sebagai teks (hanya untuk path storage lokal)
const heroImageDisplayUrl = computed(() => {
  if (!hero.value.hero_image || !hero.value.hero_image.startsWith('/public/')) return null;
  return `${API_URL}${hero.value.hero_image}`;
});

const triggerHeroImageUpload = () => heroImageInputRef.value?.click();

// Hanya simpan file ke ref, BELUM upload. Upload terjadi saat handleSubmit.
const onHeroImageFileSelected = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  heroImageFile.value = file;
  // Reset nilai hero_image string supaya preview beralih ke blob
  hero.value.hero_image = '';
  if (heroImageInputRef.value) heroImageInputRef.value.value = '';
};

const clearHeroImage = () => {
  heroImageFile.value = null;
  hero.value.hero_image = '';
  if (heroImageInputRef.value) heroImageInputRef.value.value = '';
};

// Form state
const hero = ref({
  badge: '',
  headline_prefix: '',
  headline_accent: '',
  headline_suffix: '',
  subheadline: '',
  hero_image: '',
  cta_primary_label: '',
  cta_primary_url: '',
  cta_secondary_label: '',
  cta_secondary_url: '',
});

const stats = ref<SekolahMetaStat[]>([]);
const about = ref({ headline: '', paragraphs: [''] });
const gurus = ref<SekolahMetaGuru[]>([]);
const facilities = ref<SekolahMetaFacility[]>([]);
const testimonials = ref<{
  section_title: string;
  section_desc: string;
  data: SekolahMetaTestimonial[];
}>({ section_title: '', section_desc: '', data: [] });
const contact = ref({ address: '', phone: '', email: '', hours: '' });
const footer = ref({
  tagline: '',
  copyright: '',
  social_facebook: '',
  social_instagram: '',
  social_youtube: '',
});

const customFields = ref<{ key: string; value: string }[]>([]);
const prestasi = ref<SekolahMetaPrestasi[]>([]);
const sosmed = ref<SekolahMetaSosmed[]>([]);
const ekstrakurikuler = ref<SekolahMetaEkskul[]>([]);

// Helpers - about paragraphs manual (karena simple string array)
const addParagraph = () => about.value.paragraphs.push('');
const removeParagraph = (i: number) => about.value.paragraphs.splice(i, 1);

const resetForm = () => {
  hero.value = {
    badge: '',
    headline_prefix: '',
    headline_accent: '',
    headline_suffix: '',
    subheadline: '',
    hero_image: '',
    cta_primary_label: '',
    cta_primary_url: '',
    cta_secondary_label: '',
    cta_secondary_url: '',
  };
  stats.value = [];
  about.value = { headline: '', paragraphs: [''] };
  gurus.value = [];
  facilities.value = [];
  testimonials.value = { section_title: '', section_desc: '', data: [] };
  contact.value = { address: '', phone: '', email: '', hours: '' };
  footer.value = {
    tagline: '',
    copyright: '',
    social_facebook: '',
    social_instagram: '',
    social_youtube: '',
  };
  customFields.value = [];
  prestasi.value = [];
  sosmed.value = [];
  ekstrakurikuler.value = [];
  heroImageFile.value = null;
  activeTab.value = 'hero';
};

// Load dari server
const loadMeta = (meta: SekolahMeta) => {
  hero.value = {
    badge: meta.hero?.badge ?? '',
    headline_prefix: meta.hero?.headline_prefix ?? '',
    headline_accent: meta.hero?.headline_accent ?? '',
    headline_suffix: meta.hero?.headline_suffix ?? '',
    subheadline: meta.hero?.subheadline ?? '',
    hero_image: meta.hero?.hero_image ?? '',
    cta_primary_label: meta.hero?.cta_primary?.label ?? '',
    cta_primary_url: meta.hero?.cta_primary?.url ?? '',
    cta_secondary_label: meta.hero?.cta_secondary?.label ?? '',
    cta_secondary_url: meta.hero?.cta_secondary?.url ?? '',
  };
  stats.value = meta.stats ? JSON.parse(JSON.stringify(meta.stats)) : [];
  about.value = {
    headline: meta.about?.headline ?? '',
    paragraphs: meta.about?.paragraphs?.length ? [...meta.about.paragraphs] : [''],
  };
  gurus.value = meta.gurus ? JSON.parse(JSON.stringify(meta.gurus)) : [];
  facilities.value = meta.facilities ? JSON.parse(JSON.stringify(meta.facilities)) : [];
  testimonials.value = {
    section_title: meta.testimonials?.section_title ?? '',
    section_desc: meta.testimonials?.section_desc ?? '',
    data: meta.testimonials?.data ? JSON.parse(JSON.stringify(meta.testimonials.data)) : [],
  };
  contact.value = {
    address: meta.contact?.address ?? '',
    phone: meta.contact?.phone ?? '',
    email: meta.contact?.email ?? '',
    hours: meta.contact?.hours ?? '',
  };
  footer.value = {
    tagline: meta.footer?.tagline ?? '',
    copyright: meta.footer?.copyright ?? '',
    social_facebook: meta.footer?.social?.facebook ?? '',
    social_instagram: meta.footer?.social?.instagram ?? '',
    social_youtube: meta.footer?.social?.youtube ?? '',
  };
  customFields.value = meta.custom_fields
    ? Object.entries(meta.custom_fields).map(([key, value]) => ({ key, value }))
    : [];
  prestasi.value = meta.prestasi ? JSON.parse(JSON.stringify(meta.prestasi)) : [];
  sosmed.value = meta.sosmed ? JSON.parse(JSON.stringify(meta.sosmed)) : [];
  ekstrakurikuler.value = meta.ekstrakurikuler
    ? JSON.parse(JSON.stringify(meta.ekstrakurikuler))
    : [];
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow && props.sekolah) {
      activeTab.value = 'hero';
      isLoading.value = true;
      try {
        const response = await sekolahService.getById(props.sekolah.id.toString());
        loadMeta((response.data?.meta as SekolahMeta) ?? {});
      } catch {
        loadMeta({});
      } finally {
        isLoading.value = false;
      }
    }
  },
);

// Save
const handleSubmit = async () => {
  if (!props.sekolah) return;
  isSaving.value = true;
  try {
    // Jika ada file pending, upload dulu sebelum simpan meta
    if (heroImageFile.value) {
      const uploadRes = await sekolahService.uploadMedia(
        props.sekolah.id,
        'hero_image',
        heroImageFile.value,
      );
      hero.value.hero_image = uploadRes.data.url;
      heroImageFile.value = null;
    }

    const meta: SekolahMeta = {
      hero: {
        badge: hero.value.badge || undefined,
        headline_prefix: hero.value.headline_prefix || undefined,
        headline_accent: hero.value.headline_accent || undefined,
        headline_suffix: hero.value.headline_suffix || undefined,
        subheadline: hero.value.subheadline || undefined,
        hero_image: hero.value.hero_image || undefined,
        cta_primary: hero.value.cta_primary_label
          ? { label: hero.value.cta_primary_label, url: hero.value.cta_primary_url }
          : undefined,
        cta_secondary: hero.value.cta_secondary_label
          ? { label: hero.value.cta_secondary_label, url: hero.value.cta_secondary_url }
          : undefined,
      },
      stats: stats.value.filter((s) => s.value || s.label),
      about: {
        headline: about.value.headline || undefined,
        paragraphs: about.value.paragraphs.filter((p) => p.trim()),
      },
      gurus: gurus.value.filter((g) => g.name),
      facilities: facilities.value.filter((f) => f.name),
      testimonials: {
        section_title: testimonials.value.section_title || undefined,
        section_desc: testimonials.value.section_desc || undefined,
        data: testimonials.value.data.filter((t) => t.name),
      },
      contact: {
        address: contact.value.address || undefined,
        phone: contact.value.phone || undefined,
        email: contact.value.email || undefined,
        hours: contact.value.hours || undefined,
      },
      footer: {
        tagline: footer.value.tagline || undefined,
        copyright: footer.value.copyright || undefined,
        social: {
          facebook: footer.value.social_facebook || undefined,
          instagram: footer.value.social_instagram || undefined,
          youtube: footer.value.social_youtube || undefined,
        },
      },
      custom_fields: customFields.value
        .filter((f) => f.key.trim())
        .reduce<Record<string, string>>((acc, f) => {
          acc[f.key.trim()] = f.value;
          return acc;
        }, {}),
      prestasi: prestasi.value.filter((p) => p.title),
      sosmed: sosmed.value.filter((s) => s.name),
      ekstrakurikuler: ekstrakurikuler.value.filter((e) => e.name),
    };

    await sekolahService.updateMeta(props.sekolah.id.toString(), meta);
    displayNotification('Meta konten berhasil disimpan', 'success');
    emit('saved');
  } catch {
    displayNotification('Gagal menyimpan meta konten', 'error');
  } finally {
    isSaving.value = false;
    emit('close');
    resetForm();
  }
};
</script>

<template>
  <TabFormModal
    :show="show"
    title="Edit Meta Konten"
    :subtitle="sekolah?.name"
    size="max-w-5xl"
    submit-label="Simpan Meta"
    :loading="isSaving"
    :loading-overlay="isLoading"
    loading-label="Memuat data meta..."
    :tabs="tabs"
    :active-tab="activeTab"
    @tab-change="activeTab = $event"
    @close="
      emit('close');
      resetForm();
    "
    @cancel="
      emit('close');
      resetForm();
    "
    @submit="handleSubmit"
  >
    <!-- HERO -->
    <div v-if="activeTab === 'hero'" class="space-y-5">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- Badge full width -->
        <div class="md:col-span-2">
          <InputText
            id="hero_badge"
            v-model="hero.badge"
            label="Badge / Pengumuman Kecil"
            placeholder="Penerimaan Peserta Didik Baru 2025-2026 Dibuka"
            note="Teks kecil di atas headline utama halaman landing"
          />
        </div>
        <InputText
          id="hero_prefix"
          v-model="hero.headline_prefix"
          label="Headline - Baris Pertama"
          placeholder="Tempat"
        />
        <InputText
          id="hero_accent"
          v-model="hero.headline_accent"
          label="Headline - Baris Aksen (penonjolan)"
          placeholder="Generasi Unggul"
          note="Ditampilkan dengan warna aksen"
        />
        <InputText
          id="hero_suffix"
          v-model="hero.headline_suffix"
          label="Headline - Baris Terakhir"
          placeholder="Ditempa."
        />
        <div class="md:col-span-2">
          <!-- Hero Image Uploader -->
          <label class="block text-sm font-medium text-gray-700 mb-2">Gambar Hero</label>

          <!-- Preview -->
          <div
            v-if="heroImagePreviewUrl"
            class="relative mb-3 rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
            style="height: 160px"
          >
            <img
              :src="heroImagePreviewUrl"
              alt="Hero Preview"
              class="w-full h-full object-cover"
              @error="hero.hero_image = ''"
            />
            <button
              type="button"
              class="absolute top-2 right-2 bg-white/80 hover:bg-white rounded-full w-7 h-7 flex items-center justify-center text-gray-500 hover:text-red-500 border border-gray-200 shadow-sm transition"
              title="Hapus gambar"
              @click="clearHeroImage"
            >
              <i class="fa-solid fa-xmark text-xs"></i>
            </button>
          </div>

          <!-- Empty state -->
          <div
            v-else
            class="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 mb-3"
            style="height: 130px"
          >
            <i class="fa-solid fa-image text-3xl text-gray-300 mb-2"></i>
            <span class="text-xs text-gray-400">Belum ada gambar hero</span>
          </div>

          <!-- Buttons: upload + manual URL -->
          <div class="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition disabled:opacity-60"
              @click="triggerHeroImageUpload"
            >
              <i class="fa-solid fa-upload"></i>
              Pilih Gambar
            </button>
            <span class="text-gray-300 text-xs">atau</span>
            <input
              id="hero_image_url"
              v-model="hero.hero_image"
              type="text"
              placeholder="https://... (isi manual URL)"
              class="flex-1 min-w-0 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>

          <!-- Hidden file input -->
          <input
            ref="heroImageInputRef"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            class="hidden"
            @change="onHeroImageFileSelected"
          />
          <!-- Badge pending upload -->
          <div
            v-if="heroImageFile"
            class="mt-2 inline-flex items-center gap-1.5 text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-lg px-2.5 py-1"
          >
            <i class="fa-solid fa-clock"></i>
            File dipilih: <span class="font-medium">{{ heroImageFile.name }}</span> — akan diupload
            saat menyimpan.
          </div>
          <!-- Chip URL storage -->
          <div
            v-else-if="heroImageDisplayUrl"
            class="mt-2 flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1 break-all"
          >
            <i class="fa-solid fa-link text-blue-400"></i>
            <a
              :href="heroImageDisplayUrl"
              target="_blank"
              class="hover:text-blue-600 underline underline-offset-2 transition"
              >{{ heroImageDisplayUrl }}</a
            >
          </div>
          <p class="text-xs text-gray-400 mt-1.5">Max 5MB. Format: JPG, PNG, WebP, GIF.</p>
        </div>
        <div class="md:col-span-2">
          <TextArea
            id="hero_subheadline"
            v-model="hero.subheadline"
            label="Sub-headline / Deskripsi Singkat"
            placeholder="Deskripsi singkat yang muncul di bawah headline..."
            :rows="2"
          />
        </div>
      </div>

      <div class="border-t border-gray-100 pt-5">
        <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Tombol CTA</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <InputText
            id="cta_primary_label"
            v-model="hero.cta_primary_label"
            label="CTA Primer - Label"
            placeholder="Daftar Sekarang"
          />
          <InputText
            id="cta_primary_url"
            v-model="hero.cta_primary_url"
            label="CTA Primer - URL"
            placeholder="/login"
          />
          <InputText
            id="cta_secondary_label"
            v-model="hero.cta_secondary_label"
            label="CTA Sekunder - Label"
            placeholder="Pelajari Lebih Lanjut"
          />
          <InputText
            id="cta_secondary_url"
            v-model="hero.cta_secondary_url"
            label="CTA Sekunder - URL"
            placeholder="#tentang"
          />
        </div>
      </div>
    </div>

    <!-- STATISTIK -->
    <div v-else-if="activeTab === 'stats'">
      <DynamicListField
        v-model:items="stats"
        description="Angka-angka statistik yang tampil di hero dan halaman login."
        add-label="Tambah Statistik"
        empty-label="Belum ada statistik. Klik '+ Tambah Statistik' untuk menambahkan."
        empty-icon="fa-solid fa-chart-bar"
        @add="stats.push({ value: '', label: '' })"
        @remove="stats.splice($event, 1)"
      >
        <template #default="{ item }">
          <div class="grid grid-cols-2 gap-3">
            <InputText
              :id="`stat_value_${item}`"
              v-model="item.value"
              label="Nilai"
              placeholder="95%"
            />
            <InputText
              :id="`stat_label_${item}`"
              v-model="item.label"
              label="Label"
              placeholder="Lulusan"
            />
          </div>
        </template>
      </DynamicListField>
    </div>

    <!-- TENTANG -->
    <div v-else-if="activeTab === 'about'" class="space-y-5">
      <InputText
        id="about_headline"
        v-model="about.headline"
        label="Judul Section"
        placeholder="Berdiri & Mengabdi untuk Aceh Tamiang"
      />

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <label class="block text-sm font-medium text-gray-700">Paragraf Deskripsi</label>
          <button
            type="button"
            @click="addParagraph"
            class="inline-flex items-center gap-1.5 text-xs font-bold text-seulanga-primary border border-seulanga-primary/30 bg-seulanga-primary/5 hover:bg-seulanga-primary/10 px-3 py-1.5 rounded-lg transition-colors"
          >
            <font-awesome-icon icon="fa-solid fa-plus" class="text-[10px]" />
            Tambah Paragraf
          </button>
        </div>
        <div v-for="(_, i) in about.paragraphs" :key="i" class="flex gap-2 items-start">
          <TextArea
            :id="`para_${i}`"
            v-model="about.paragraphs[i]"
            :placeholder="`Paragraf ${i + 1}...`"
            :rows="3"
            class="flex-1"
          />
          <button
            v-if="about.paragraphs.length > 1"
            type="button"
            @click="removeParagraph(i)"
            class="mt-8 w-7 h-7 flex items-center justify-center rounded-lg bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 transition flex-shrink-0"
          >
            <font-awesome-icon icon="fa-solid fa-trash-can" class="text-xs" />
          </button>
        </div>
      </div>
    </div>

    <!-- GURU -->
    <div v-else-if="activeTab === 'gurus'">
      <DynamicListField
        v-model:items="gurus"
        description="Data tim pengajar yang tampil di landing page."
        add-label="Tambah Guru"
        empty-label="Belum ada data guru. Klik '+ Tambah Guru' untuk menambahkan."
        empty-icon="fa-solid fa-chalkboard-user"
        @add="gurus.push({ name: '', role: '', img: '' })"
        @remove="gurus.splice($event, 1)"
      >
        <template #default="{ item }">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <InputText
              :id="`guru_name_${item}`"
              v-model="item.name"
              label="Nama Lengkap"
              placeholder="Ibu Sari Dewi, S.Pd"
            />
            <InputText
              :id="`guru_role_${item}`"
              v-model="item.role"
              label="Jabatan / Mata Pelajaran"
              placeholder="Matematika"
            />
            <InputText
              :id="`guru_img_${item}`"
              v-model="item.img"
              label="URL Foto"
              placeholder="https://..."
            />
          </div>
        </template>
      </DynamicListField>
    </div>

    <!-- FASILITAS -->
    <div v-else-if="activeTab === 'facilities'">
      <DynamicListField
        v-model:items="facilities"
        description="Foto-foto fasilitas sekolah yang ditampilkan di landing page."
        add-label="Tambah Fasilitas"
        empty-label="Belum ada fasilitas. Klik '+ Tambah Fasilitas' untuk menambahkan."
        empty-icon="fa-solid fa-school"
        @add="facilities.push({ name: '', img: '', span: '' })"
        @remove="facilities.splice($event, 1)"
      >
        <template #default="{ item }">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <InputText
              :id="`fac_name_${item}`"
              v-model="item.name"
              label="Nama Fasilitas"
              placeholder="Perpustakaan"
            />
            <InputText
              :id="`fac_img_${item}`"
              v-model="item.img"
              label="URL Foto"
              placeholder="https://..."
            />
            <InputText
              :id="`fac_span_${item}`"
              v-model="item.span"
              label="CSS Span"
              placeholder="col-span-2 row-span-2"
              note="Opsional - untuk grid layout khusus"
            />
          </div>
        </template>
      </DynamicListField>
    </div>

    <!-- TESTIMONI -->
    <div v-else-if="activeTab === 'testimonials'" class="space-y-5">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          id="testi_section_title"
          v-model="testimonials.section_title"
          label="Judul Section"
          placeholder="Kata Mereka"
        />
        <InputText
          id="testi_section_desc"
          v-model="testimonials.section_desc"
          label="Deskripsi Section"
          placeholder="Cerita nyata dari siswa dan orang tua..."
        />
      </div>

      <div class="border-t border-gray-100 pt-5">
        <DynamicListField
          v-model:items="testimonials.data"
          add-label="Tambah Testimoni"
          empty-label="Belum ada testimoni. Klik '+ Tambah Testimoni' untuk menambahkan."
          empty-icon="fa-solid fa-comments"
          @add="testimonials.data.push({ name: '', role: '', content: '', img: '', dark: false })"
          @remove="testimonials.data.splice($event, 1)"
        >
          <template #default="{ item, index }">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <InputText
                :id="`t_name_${index}`"
                v-model="item.name"
                label="Nama"
                placeholder="Bapak / Ibu..."
              />
              <InputText
                :id="`t_role_${index}`"
                v-model="item.role"
                label="Peran"
                placeholder="Orang Tua Siswa Kelas XI"
              />
              <InputText
                :id="`t_img_${index}`"
                v-model="item.img"
                label="URL Foto"
                placeholder="https://..."
              />
              <InputCheckbox
                :id="`t_dark_${index}`"
                v-model="item.dark"
                label="Style Kartu"
                text="Background gelap (penonjolan)"
              />
              <div class="md:col-span-2">
                <TextArea
                  :id="`t_content_${index}`"
                  v-model="item.content"
                  label="Isi Testimoni"
                  placeholder='"Sekolah ini benar-benar mengubah...'
                  :rows="3"
                />
              </div>
            </div>
          </template>
        </DynamicListField>
      </div>
    </div>

    <!-- KONTAK -->
    <div v-else-if="activeTab === 'contact'" class="space-y-5">
      <TextArea
        id="contact_address"
        v-model="contact.address"
        label="Alamat Lengkap"
        placeholder="Jl. Pendidikan No. 1, Karang Baru, Aceh Tamiang"
        :rows="2"
      />
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InputText
          id="contact_phone"
          v-model="contact.phone"
          label="Nomor Telepon"
          placeholder="(0641) 123456"
        />
        <InputText
          id="contact_email"
          v-model="contact.email"
          label="Email Resmi"
          placeholder="sekolah@aceh.sch.id"
        />
        <InputText
          id="contact_hours"
          v-model="contact.hours"
          label="Jam Operasional"
          placeholder="Senin-Jumat, 07.30-16.00 WIB"
        />
      </div>
    </div>

    <!-- FOOTER & SOSMED -->
    <div v-else-if="activeTab === 'footer'" class="space-y-5">
      <TextArea
        id="footer_tagline"
        v-model="footer.tagline"
        label="Tagline Footer"
        placeholder="Mencetak generasi terampil, berkarakter, dan berdaya saing tinggi..."
        :rows="2"
      />
      <InputText
        id="footer_copyright"
        v-model="footer.copyright"
        label="Teks Copyright"
        placeholder="© 2025 Nama Sekolah. Hak Cipta Dilindungi."
      />
      <div class="border-t border-gray-100 pt-5">
        <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
          <font-awesome-icon icon="fa-solid fa-share-nodes" class="mr-1.5" />
          Media Sosial - Link Cepat
        </p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <InputText
            id="footer_facebook"
            v-model="footer.social_facebook"
            label="Facebook URL"
            placeholder="https://facebook.com/..."
          />
          <InputText
            id="footer_instagram"
            v-model="footer.social_instagram"
            label="Instagram URL"
            placeholder="https://instagram.com/..."
          />
          <InputText
            id="footer_youtube"
            v-model="footer.social_youtube"
            label="YouTube URL"
            placeholder="https://youtube.com/..."
          />
        </div>
      </div>

      <div class="border-t border-gray-100 pt-5">
        <p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
          <font-awesome-icon icon="fa-solid fa-list" class="mr-1.5" />
          Daftar Sosial Media (tampil di Landing Page)
        </p>
        <DynamicListField
          v-model:items="sosmed"
          add-label="Tambah Akun Sosmed"
          empty-label="Belum ada sosial media. Klik '+ Tambah Akun Sosmed' untuk menambahkan."
          empty-icon="fa-solid fa-share-nodes"
          @add="
            sosmed.push({ name: '', handle: '', url: '', icon: '', bgClass: '', followers: '' })
          "
          @remove="sosmed.splice($event, 1)"
        >
          <template #default="{ item, index }">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <InputText
                :id="`sosmed_name_${index}`"
                v-model="item.name"
                label="Nama Platform"
                placeholder="Instagram"
              />
              <InputText
                :id="`sosmed_handle_${index}`"
                v-model="item.handle"
                label="Username / Handle"
                placeholder="@sman1selanga"
              />
              <InputText
                :id="`sosmed_url_${index}`"
                v-model="item.url"
                label="URL"
                placeholder="https://instagram.com/..."
              />
              <InputText
                :id="`sosmed_icon_${index}`"
                v-model="item.icon"
                label="Emoji Ikon"
                placeholder="📷"
                note="Gunakan emoji sebagai ikon"
              />
              <InputText
                :id="`sosmed_followers_${index}`"
                v-model="item.followers"
                label="Jumlah Pengikut"
                placeholder="⬆ 12.4K Pengikut"
              />
              <InputText
                :id="`sosmed_bgclass_${index}`"
                v-model="item.bgClass"
                label="Warna Latar (CSS class)"
                placeholder="bg-[#E1306C]"
                note="Opsional, warna latar ikon"
              />
            </div>
          </template>
        </DynamicListField>
      </div>
    </div>

    <!-- PRESTASI -->
    <div v-else-if="activeTab === 'prestasi'">
      <DynamicListField
        v-model:items="prestasi"
        description="Daftar prestasi unggulan sekolah yang ditampilkan di landing page."
        add-label="Tambah Prestasi"
        empty-label="Belum ada prestasi. Klik '+ Tambah Prestasi' untuk menambahkan."
        empty-icon="fa-solid fa-trophy"
        @add="prestasi.push({ icon: '🏆', title: '', desc: '', year: '' })"
        @remove="prestasi.splice($event, 1)"
      >
        <template #default="{ item, index }">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <InputText
              :id="`pres_icon_${index}`"
              v-model="item.icon"
              label="Emoji Ikon"
              placeholder="🥇"
            />
            <InputText
              :id="`pres_year_${index}`"
              v-model="item.year"
              label="Tahun"
              placeholder="2024"
            />
            <div class="md:col-span-2">
              <InputText
                :id="`pres_title_${index}`"
                v-model="item.title"
                label="Judul Prestasi"
                placeholder="Juara 1 OSN Matematika Tingkat Provinsi"
              />
            </div>
            <div class="md:col-span-3">
              <TextArea
                :id="`pres_desc_${index}`"
                v-model="item.desc"
                label="Deskripsi"
                placeholder="Siswa kami meraih medali emas pada..."
                :rows="2"
              />
            </div>
          </div>
        </template>
      </DynamicListField>
    </div>

    <!-- EKSKUL -->
    <div v-else-if="activeTab === 'ekskul'">
      <DynamicListField
        v-model:items="ekstrakurikuler"
        description="Daftar ekstrakurikuler yang aktif di sekolah."
        add-label="Tambah Ekskul"
        empty-label="Belum ada ekskul. Klik '+ Tambah Ekskul' untuk menambahkan."
        empty-icon="fa-solid fa-basketball"
        @add="ekstrakurikuler.push({ name: '', icon: '🏀' })"
        @remove="ekstrakurikuler.splice($event, 1)"
      >
        <template #default="{ item, index }">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <InputText
              :id="`ekskul_icon_${index}`"
              v-model="item.icon"
              label="Emoji Ikon"
              placeholder="⚽"
            />
            <InputText
              :id="`ekskul_name_${index}`"
              v-model="item.name"
              label="Nama Ekstrakurikuler"
              placeholder="Pramuka / Futsal"
            />
          </div>
        </template>
      </DynamicListField>
    </div>

    <!-- CUSTOM FIELDS -->
    <div v-else-if="activeTab === 'custom_fields'" class="space-y-4">
      <div class="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex gap-3">
        <font-awesome-icon
          icon="fa-solid fa-circle-info"
          class="text-blue-400 mt-0.5 flex-shrink-0"
        />
        <div class="text-xs text-blue-600 leading-relaxed">
          <p class="font-bold mb-1">Tentang Custom Fields</p>
          <p>
            Tambahkan data tambahan yang spesifik untuk sekolah ini (mis: visi, misi, akreditasi,
            nama kepala sekolah). Data ini tidak ditampilkan di landing page secara otomatis, namun
            tersedia di meta dan bisa diakses oleh developer untuk kebutuhan khusus.
          </p>
        </div>
      </div>

      <DynamicListField
        v-model:items="customFields"
        add-label="Tambah Field"
        empty-label="Belum ada custom field. Klik '+ Tambah Field' untuk menambahkan."
        empty-icon="fa-solid fa-sliders"
        @add="customFields.push({ key: '', value: '' })"
        @remove="customFields.splice($event, 1)"
      >
        <template #default="{ item, index }">
          <div class="grid grid-cols-5 gap-3">
            <div class="col-span-2">
              <InputText
                :id="`cf_key_${index}`"
                v-model="item.key"
                label="Nama Field"
                placeholder="visi / akreditasi / kepala_sekolah"
                note="Gunakan huruf kecil tanpa spasi"
              />
            </div>
            <div class="col-span-3">
              <InputText
                :id="`cf_value_${index}`"
                v-model="item.value"
                label="Nilai"
                placeholder="Isi nilai dari field ini..."
              />
            </div>
          </div>
        </template>
      </DynamicListField>
    </div>
  </TabFormModal>

  <!-- Notification Modal -->
  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>
