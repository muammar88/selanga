<script setup lang="ts">
import { IconMap, IconArrowBackUp, IconSearch, IconCloudUpload } from '@tabler/icons-vue';

import { useNotification } from '@/composables/useNotification';
import { pengaturanUmumService } from '@/service/sekolah/pengaturan_umum';
import { useSekolahStore } from '@/stores/sekolahStore';
import type { SekolahMeta } from '@/stores/sekolahStore';
import { getSafeErrorDiagnostics } from '@/utils/errorDiagnostics';
import {
  applyPengaturanUmumResponse,
  buildPengaturanUmumFormData,
  createPengaturanUmumForm,
  normalizePengaturanUmumColors,
  resetPengaturanUmumColors,
  type SchoolColorErrors,
  type SchoolColorField,
  type PengaturanUmumResponse,
} from './pengaturanUmum.utils';
import { createSchoolThemeStyle } from '@/utils/schoolBranding';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

// Components
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import ImageCropModal from '@/components/Modal/ImageCropModal.vue';
import Notification from '@/components/Modal/Notification.vue';

const sekolahStore = useSekolahStore();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const form = ref(createPengaturanUmumForm());

const currentLogo = ref('');
const currentIcon = ref('');
const currentSidebarBuildingImage = ref('');
const logoFile = ref<File | null>(null);
const iconFile = ref<File | null>(null);
const sidebarBuildingImageFile = ref<File | null>(null);

const logoPreview = ref<string | null>(null);
const iconPreview = ref<string | null>(null);
const sidebarBuildingImagePreview = ref<string | null>(null);
const removeSidebarBuildingImage = ref(false);
const sidebarBuildingImagePreviewFailed = ref(false);

const isLoading = ref(false);
const isSubmitting = ref(false);

const showAccessToken = ref(false);
const showRefreshToken = ref(false);
const hasAccessToken = ref(false);
const hasRefreshToken = ref(false);
const colorErrors = ref<SchoolColorErrors>({});

const initialCoordinates = ref({ latitude: '', longitude: '' });
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_SIDEBAR_BUILDING_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const themeStyle = computed(() =>
  createSchoolThemeStyle(
    sekolahStore.pageMeta.primary_color,
    sekolahStore.pageMeta.secondary_color,
  ),
);

// Crop Modal State
const showCropModal = ref(false);
const cropTarget = ref<'logo' | 'icon' | 'sidebar_building_image' | null>(null);
const pendingCropFile = ref<File | null>(null);
const cropAspectRatio = ref<number | null>(null);

const applyServerSettings = (data: PengaturanUmumResponse) => {
  const applied = applyPengaturanUmumResponse(form.value, data);
  initialCoordinates.value.latitude = form.value.latitude;
  initialCoordinates.value.longitude = form.value.longitude;
  hasAccessToken.value = applied.hasAccessToken;
  hasRefreshToken.value = applied.hasRefreshToken;
  currentIcon.value = applied.currentIcon;
  currentLogo.value = applied.currentLogo;
  currentSidebarBuildingImage.value = applied.currentSidebarBuildingImage;
  sidebarBuildingImagePreviewFailed.value = false;
  colorErrors.value = {};
  sekolahStore.setThemeColors(applied.colors.primary, applied.colors.secondary);
  if (data.meta !== undefined) {
    sekolahStore.setPageMeta({
      meta: (data.meta ?? {}) as SekolahMeta,
    });
  }
};

const fetchData = async (): Promise<boolean> => {
  isLoading.value = true;
  try {
    const response = await pengaturanUmumService.get();
    if (!response?.data) {
      throw new Error('Respons pengaturan umum tidak lengkap.');
    }
    applyServerSettings(response.data);
    return true;
  } catch (error) {
    console.error('Gagal memuat data pengaturan umum:', getSafeErrorDiagnostics(error));
    displayNotification('Gagal memuat data pengaturan umum', 'error');
    return false;
  } finally {
    isLoading.value = false;
    nextTick(() => {
      setTimeout(() => {
        initMap();
      }, 500);
    });
  }
};

const openCropModal = (file: File, target: 'logo' | 'icon' | 'sidebar_building_image') => {
  pendingCropFile.value = file;
  cropTarget.value = target;
  cropAspectRatio.value =
    target === 'icon' ? 1 : target === 'sidebar_building_image' ? 4 / 5 : null;
  showCropModal.value = true;
};

const onLogoChange = (event: Event) => {
  const target = event.target as any;
  if (target.files && target.files[0]) openCropModal(target.files[0], 'logo');
  target.value = '';
};

const onIconChange = (event: Event) => {
  const target = event.target as any;
  if (target.files && target.files[0]) openCropModal(target.files[0], 'icon');
  target.value = '';
};

const onLogoDrop = (event: DragEvent) => {
  event.preventDefault();
  const file = event.dataTransfer?.files?.[0];
  if (file && file.type.startsWith('image/')) openCropModal(file, 'logo');
};

const onIconDrop = (event: DragEvent) => {
  event.preventDefault();
  const file = event.dataTransfer?.files?.[0];
  if (file && file.type.startsWith('image/')) openCropModal(file, 'icon');
};

const clearSidebarBuildingImageObjectUrl = () => {
  if (!sidebarBuildingImagePreview.value) return;
  if (typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(sidebarBuildingImagePreview.value);
  }
  sidebarBuildingImagePreview.value = null;
};

const setSidebarBuildingImageDraft = (file: File) => {
  clearSidebarBuildingImageObjectUrl();
  sidebarBuildingImageFile.value = file;
  sidebarBuildingImagePreview.value = URL.createObjectURL(file);
  removeSidebarBuildingImage.value = false;
  sidebarBuildingImagePreviewFailed.value = false;
};

const handleSidebarBuildingImageSelection = (file: File) => {
  if (!ALLOWED_SIDEBAR_BUILDING_TYPES.has(file.type)) {
    displayNotification('Foto harus berupa JPEG, PNG, atau WebP.', 'error');
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    displayNotification('Ukuran foto maksimal 2 MiB.', 'error');
    return;
  }
  openCropModal(file, 'sidebar_building_image');
};

const onSidebarBuildingImageChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) handleSidebarBuildingImageSelection(file);
  target.value = '';
};

const onSidebarBuildingImageDrop = (event: DragEvent) => {
  event.preventDefault();
  const file = event.dataTransfer?.files?.[0];
  if (file) handleSidebarBuildingImageSelection(file);
};

const closeCropModal = () => {
  showCropModal.value = false;
  pendingCropFile.value = null;
  cropTarget.value = null;
};

const onCropDone = (blob: Blob, preview: string) => {
  const target = cropTarget.value;
  if (!target) return;
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  const file = new File([blob], `${target}.${ext}`, { type: blob.type });
  if (cropTarget.value === 'logo') {
    logoFile.value = file;
    logoPreview.value = preview;
  } else if (cropTarget.value === 'icon') {
    iconFile.value = file;
    iconPreview.value = preview;
  } else {
    setSidebarBuildingImageDraft(file);
  }
  closeCropModal();
};

const handleRemoveSidebarBuildingImage = () => {
  clearSidebarBuildingImageObjectUrl();
  sidebarBuildingImageFile.value = null;
  removeSidebarBuildingImage.value = true;
};

const handleCancelRemoveSidebarBuildingImage = () => {
  removeSidebarBuildingImage.value = false;
  sidebarBuildingImagePreviewFailed.value = false;
};

const handleSidebarBuildingImagePreviewError = () => {
  sidebarBuildingImagePreviewFailed.value = true;
};

const sidebarBuildingImageDisplay = computed(() => {
  if (removeSidebarBuildingImage.value) return '';
  return (
    sidebarBuildingImagePreview.value ||
    (sidebarBuildingImagePreviewFailed.value ? '' : currentSidebarBuildingImage.value)
  );
});

const clearColorError = (field: SchoolColorField) => {
  if (!colorErrors.value[field]) return;
  colorErrors.value = {
    ...colorErrors.value,
    [field]: undefined,
  };
};

const handleResetColors = () => {
  resetPengaturanUmumColors(form.value);
  colorErrors.value = {};
};

const handleSubmit = async () => {
  if (isSubmitting.value) return;
  if (!form.value.name) {
    displayNotification('Nama sekolah tidak boleh kosong', 'error');
    return;
  }

  const normalizedColors = normalizePengaturanUmumColors(
    form.value.primary_color,
    form.value.secondary_color,
  );
  colorErrors.value = normalizedColors.errors;

  if (Object.keys(normalizedColors.errors).length > 0) {
    displayNotification('Periksa format warna utama dan sekunder sebelum menyimpan.', 'error');
    return;
  }

  form.value.primary_color = normalizedColors.primary_color;
  form.value.secondary_color = normalizedColors.secondary_color;
  isSubmitting.value = true;
  try {
    const formData = buildPengaturanUmumFormData(form.value);

    if (logoFile.value) {
      formData.append('logo', logoFile.value);
    }
    if (iconFile.value) {
      formData.append('icon', iconFile.value);
    }
    if (sidebarBuildingImageFile.value) {
      formData.append('sidebar_building_image', sidebarBuildingImageFile.value);
    } else if (removeSidebarBuildingImage.value) {
      formData.append('remove_sidebar_building_image', 'true');
    }

    const response = await pengaturanUmumService.update(formData);
    const data = response?.data;
    if (!data) {
      throw new Error('Respons penyimpanan pengaturan umum tidak lengkap.');
    }

    applyServerSettings(data);
    sekolahStore.setPageMeta({
      title: data.name || sekolahStore.pageMeta.title,
      logo: data.logo || sekolahStore.pageMeta.logo,
      icon: data.icon || sekolahStore.pageMeta.icon,
      meta: (data.meta ?? {}) as SekolahMeta,
    });

    // Clean preview state
    logoPreview.value = null;
    iconPreview.value = null;
    logoFile.value = null;
    iconFile.value = null;
    sidebarBuildingImageFile.value = null;
    clearSidebarBuildingImageObjectUrl();
    removeSidebarBuildingImage.value = false;

    const refreshed = await fetchData();
    displayNotification(
      refreshed
        ? 'Pengaturan umum berhasil diperbarui'
        : 'Pengaturan tersimpan, tetapi data terbaru gagal dimuat ulang',
      refreshed ? 'success' : 'warning',
    );
  } catch (error: any) {
    console.error('Gagal memperbarui pengaturan umum:', getSafeErrorDiagnostics(error));
    const errMessage = error.response?.data?.message || 'Gagal memperbarui data pengaturan umum';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isSubmitting.value = false;
  }
};

onBeforeUnmount(() => {
  clearSidebarBuildingImageObjectUrl();
});

const map = ref<any>(null);
const marker = ref<any>(null);
const circle = ref<any>(null);
const searchLocation = ref('');
const isMapLoaded = ref(false);

const loadLeafletScript = () => {
  return new Promise<void>((resolve) => {
    const win = window as any;
    if (win.L) {
      resolve();
      return;
    }
    const doc = win.document;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    doc.head.appendChild(link);

    const script = doc.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve();
    doc.head.appendChild(script);
  });
};

const initMap = () => {
  const L = (window as any).L;
  if (!L) return;

  const lat = parseFloat(form.value.latitude) || -6.1751;
  const lng = parseFloat(form.value.longitude) || 106.865;
  const radius = parseFloat(form.value.attendance_radius) || 100;

  const container = document.getElementById('map-container');
  if (!container) return;

  isMapLoaded.value = false;

  if (map.value) {
    try {
      map.value.off();
      map.value.remove();
    } catch (e) {
      console.warn('Map removal warning:', e);
    }
    map.value = null;
  }

  map.value = L.map(container).setView([lat, lng], 15);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map.value);

  circle.value = L.circle([lat, lng], {
    color: '#4f46e5',
    fillColor: '#6366f1',
    fillOpacity: 0.25,
    radius: radius,
  }).addTo(map.value);

  marker.value = L.marker([lat, lng], { draggable: true }).addTo(map.value);

  map.value.on('click', (e: any) => {
    const { lat, lng } = e.latlng;
    marker.value.setLatLng([lat, lng]);
    circle.value.setLatLng([lat, lng]);
    form.value.latitude = String(lat.toFixed(6));
    form.value.longitude = String(lng.toFixed(6));
  });

  marker.value.on('drag', (e: any) => {
    const { lat, lng } = e.target.getLatLng();
    circle.value.setLatLng([lat, lng]);
  });

  marker.value.on('dragend', (e: any) => {
    const { lat, lng } = e.target.getLatLng();
    circle.value.setLatLng([lat, lng]);
    form.value.latitude = String(lat.toFixed(6));
    form.value.longitude = String(lng.toFixed(6));
  });

  isMapLoaded.value = true;
};

const searchSuggestions = ref<any[]>([]);
const isSearchingSuggestions = ref(false);
let debounceTimeout: any = null;

const debounceSearch = () => {
  if (debounceTimeout) clearTimeout(debounceTimeout);
  debounceTimeout = setTimeout(fetchSuggestions, 450);
};

const fetchSuggestions = async () => {
  if (searchLocation.value.trim().length < 3) {
    searchSuggestions.value = [];
    return;
  }
  try {
    isSearchingSuggestions.value = true;
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(
        searchLocation.value,
      )}`,
    );
    const data = await res.json();
    searchSuggestions.value = Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('Gagal memuat saran lokasi:', err);
  } finally {
    isSearchingSuggestions.value = false;
  }
};

const selectSuggestion = (item: any) => {
  searchLocation.value = item.display_name;
  searchSuggestions.value = [];

  const parsedLat = parseFloat(item.lat);
  const parsedLng = parseFloat(item.lon);

  if (map.value && marker.value && circle.value) {
    map.value.setView([parsedLat, parsedLng], 16);
    marker.value.setLatLng([parsedLat, parsedLng]);
    circle.value.setLatLng([parsedLat, parsedLng]);
  }

  form.value.latitude = String(parsedLat.toFixed(6));
  form.value.longitude = String(parsedLng.toFixed(6));
};

const handleResetLocation = () => {
  form.value.latitude = initialCoordinates.value.latitude;
  form.value.longitude = initialCoordinates.value.longitude;
  if (isMapLoaded.value && map.value && form.value.latitude && form.value.longitude) {
    const lat = parseFloat(form.value.latitude);
    const lng = parseFloat(form.value.longitude);
    map.value.setView([lat, lng], 15);
    marker.value.setLatLng([lat, lng]);
    circle.value.setLatLng([lat, lng]);
  }
};

const handlePanToPin = () => {
  if (isMapLoaded.value && map.value && marker.value) {
    const pos = marker.value.getLatLng();
    map.value.panTo(pos);
  }
};

const handleSearchLocation = async () => {
  if (!searchLocation.value.trim()) return;
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        searchLocation.value,
      )}`,
    );
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      const { lat, lon } = data[0];
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lon);

      if (map.value && marker.value && circle.value) {
        map.value.setView([parsedLat, parsedLng], 15);
        marker.value.setLatLng([parsedLat, parsedLng]);
        circle.value.setLatLng([parsedLat, parsedLng]);
      }

      form.value.latitude = String(parsedLat.toFixed(6));
      form.value.longitude = String(parsedLng.toFixed(6));
    } else {
      displayNotification('Lokasi tidak ditemukan.', 'error');
    }
  } catch (err) {
    console.error('Gagal mencari lokasi:', err);
    displayNotification('Gagal melakukan pencarian lokasi.', 'error');
  }
};

watch([() => form.value.latitude, () => form.value.longitude], ([newLat, newLng]) => {
  if (isMapLoaded.value && map.value && marker.value && circle.value) {
    const lat = parseFloat(newLat);
    const lng = parseFloat(newLng);
    if (!isNaN(lat) && !isNaN(lng)) {
      const currentPos = marker.value.getLatLng();
      if (currentPos.lat !== lat || currentPos.lng !== lng) {
        marker.value.setLatLng([lat, lng]);
        circle.value.setLatLng([lat, lng]);
        map.value.panTo([lat, lng]);
      }
    }
  }
});

watch(
  () => form.value.attendance_radius,
  (newRadius) => {
    if (isMapLoaded.value && circle.value) {
      const radius = parseFloat(newRadius) || 0;
      circle.value.setRadius(radius);
    }
  },
);

onMounted(async () => {
  fetchData();
  try {
    await loadLeafletScript();
    setTimeout(() => {
      initMap();
    }, 400);
  } catch (err) {
    console.error('Gagal memuat Leaflet Map:', err);
  }
});
</script>

<template>
  <div class="px-8 py-6" :style="themeStyle">
    <!-- Header -->
    <div class="mb-10 flex items-center justify-between">
      <div>
        <h1
          class="school-settings-accent text-3xl font-black mb-2 uppercase tracking-tight font-semibold"
        >
          Pengaturan Umum
        </h1>
        <p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">
          Kustomisasi Identitas, Akses Token, & Media Sekolah
        </p>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex justify-center items-center py-24">
      <LoadingSpinner />
    </div>

    <!-- Form Section -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Form Input Column -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Section 1: Identitas Sekolah -->
        <div
          class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md"
        >
          <div class="flex items-center gap-3 mb-5">
            <div
              class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold"
            >
              1
            </div>
            <h2 class="text-lg font-bold text-gray-800">Identitas Sekolah</h2>
          </div>
          <div class="space-y-4">
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700"
                >Nama Sekolah <span class="text-rose-500">*</span></label
              >
              <input
                v-model="form.name"
                type="text"
                placeholder="Masukkan nama sekolah..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Alamat Sekolah</label>
              <textarea
                v-model="form.alamat"
                rows="3"
                placeholder="Masukkan alamat sekolah..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none resize-none"
              ></textarea>
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Kabupaten / Kota</label>
              <input
                v-model="form.kabupaten_kota"
                type="text"
                placeholder="Contoh: Kota Banda Aceh"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700"> Tagline Sekolah </label>
              <input
                v-model="form.tagline"
                type="text"
                placeholder="Contoh: Unggul · Berkarakter · Berprestasi"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none"
              />
              <p class="text-xs text-gray-400 mt-1">
                Ditampilkan di header, footer, dan halaman login.
              </p>
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700"> Deskripsi Umum Sekolah </label>
              <textarea
                v-model="form.description"
                rows="3"
                placeholder="Masukkan deskripsi singkat sekolah..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition outline-none resize-none"
              ></textarea>
              <p class="text-xs text-gray-400 mt-1">
                Deskripsi ini juga akan digunakan sebagai <strong>Subheadline</strong> di area Hero.
              </p>
            </div>
          </div>
        </div>

        <!-- Section 2: Koordinat & Jangkauan -->
        <div
          class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md"
        >
          <div class="flex items-center justify-between mb-5">
            <div class="flex items-center gap-3">
              <div
                class="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold"
              >
                2
              </div>
              <h2 class="text-lg font-bold text-gray-800">Lokasi & Jangkauan</h2>
            </div>

            <div class="flex gap-2">
              <button
                type="button"
                @click="handlePanToPin"
                class="px-3 py-1.5 bg-gray-50 text-gray-600 hover:bg-gray-100 hover:text-gray-800 font-bold text-[11px] rounded-lg transition select-none flex items-center justify-center gap-1.5 border border-gray-200"
                title="Arahkan kembali ke titik peta saat ini"
              >
                <IconMap />
                <span>Pan to Pin</span>
              </button>
              <button
                type="button"
                @click="handleResetLocation"
                class="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 font-bold text-[11px] rounded-lg transition select-none flex items-center justify-center gap-1.5 border border-rose-100"
                title="Kembalikan posisi pin ke awal (sesuai data tersimpan)"
              >
                <IconArrowBackUp />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <!-- Location Search Field -->
          <div class="space-y-1 mb-4 relative">
            <label class="block text-sm font-bold text-gray-700">Cari Lokasi / Nama Tempat</label>
            <div class="flex gap-2">
              <input
                v-model="searchLocation"
                type="text"
                placeholder="Misal: SDN 1 Langsa"
                class="flex-1 rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none"
                @input="debounceSearch"
                @keyup.enter="handleSearchLocation"
              />
              <button
                type="button"
                @click="handleSearchLocation"
                class="school-theme-primary-action px-5 py-3 font-bold text-sm rounded-xl transition select-none flex items-center justify-center gap-1.5"
              >
                <IconSearch class="text-xs" />
                Cari
              </button>
            </div>

            <!-- Suggestion Results -->
            <ul
              v-if="searchSuggestions.length > 0"
              class="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-[9999] overflow-hidden max-h-[220px] overflow-y-auto divide-y divide-gray-50"
            >
              <li
                v-for="item in searchSuggestions"
                :key="item.place_id"
                @click="selectSuggestion(item)"
                class="px-4 py-3 text-xs text-gray-700 hover:bg-indigo-50 transition cursor-pointer select-none flex items-center gap-2 font-medium"
              >
                <IconMap class="text-indigo-500 flex-shrink-0" />
                <span>{{ item.display_name }}</span>
              </li>
            </ul>

            <div
              v-if="isSearchingSuggestions"
              class="absolute right-24 top-11 flex items-center gap-1.5 text-gray-400 select-none pointer-events-none"
            >
              <span class="text-[10px] font-bold uppercase tracking-wider animate-pulse"
                >Searching...</span
              >
            </div>
          </div>

          <!-- Mini Map Container -->
          <div
            id="map-container"
            class="w-full h-[320px] bg-gray-50 rounded-xl overflow-hidden border border-gray-100 mb-5 z-0"
          ></div>

          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Latitude</label>
              <input
                v-model="form.latitude"
                type="number"
                step="any"
                placeholder="Contoh: -6.1751"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Longitude</label>
              <input
                v-model="form.longitude"
                type="number"
                step="any"
                placeholder="Contoh: 106.8650"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Radius Kehadiran (meter)</label>
              <input
                v-model="form.attendance_radius"
                type="number"
                step="any"
                placeholder="Contoh: 100"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Zona Waktu Sekolah</label>
              <select
                v-model="form.timezone"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition outline-none bg-white"
              >
                <option value="Asia/Jakarta">WIB - Asia/Jakarta</option>
                <option value="Asia/Makassar">WITA - Asia/Makassar</option>
                <option value="Asia/Jayapura">WIT - Asia/Jayapura</option>
              </select>
              <p class="text-[10px] text-gray-400">
                Dipakai untuk menafsirkan tanggal dan jam presensi sekolah.
              </p>
            </div>
          </div>
        </div>

        <!-- Section 3: Pengaturan Tema & Warna -->
        <div
          class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md"
        >
          <div class="flex items-center gap-3 mb-5">
            <div
              class="w-8 h-8 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center font-bold"
            >
              3
            </div>
            <h2 class="text-lg font-bold text-gray-800">Pengaturan Tema & Warna</h2>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Primary Color -->
            <div class="space-y-2">
              <label class="block text-sm font-bold text-gray-700">Warna Utama (Primary)</label>
              <div class="flex items-center gap-3">
                <div
                  class="relative w-12 h-12 rounded-xl overflow-hidden shadow-sm border border-gray-200 shrink-0"
                >
                  <input
                    v-model="form.primary_color"
                    type="color"
                    class="absolute -top-2 -left-2 w-16 h-16 cursor-pointer"
                  />
                </div>
                <input
                  v-model="form.primary_color"
                  type="text"
                  :aria-invalid="Boolean(colorErrors.primary_color)"
                  aria-describedby="pengaturan-primary-color-help"
                  @input="clearColorError('primary_color')"
                  class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition outline-none font-mono uppercase"
                />
              </div>
              <p
                v-if="colorErrors.primary_color"
                id="pengaturan-primary-color-help"
                role="alert"
                class="text-xs font-medium text-rose-600"
              >
                {{ colorErrors.primary_color }}
              </p>
            </div>

            <!-- Secondary Color -->
            <div class="space-y-2">
              <label class="block text-sm font-bold text-gray-700"
                >Warna Sekunder (Secondary)</label
              >
              <div class="flex items-center gap-3">
                <div
                  class="relative w-12 h-12 rounded-xl overflow-hidden shadow-sm border border-gray-200 shrink-0"
                >
                  <input
                    v-model="form.secondary_color"
                    type="color"
                    class="absolute -top-2 -left-2 w-16 h-16 cursor-pointer"
                  />
                </div>
                <input
                  v-model="form.secondary_color"
                  type="text"
                  :aria-invalid="Boolean(colorErrors.secondary_color)"
                  aria-describedby="pengaturan-secondary-color-help"
                  @input="clearColorError('secondary_color')"
                  class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-pink-500 focus:ring-1 focus:ring-pink-500 transition outline-none font-mono uppercase"
                />
              </div>
              <p
                v-if="colorErrors.secondary_color"
                id="pengaturan-secondary-color-help"
                role="alert"
                class="text-xs font-medium text-rose-600"
              >
                {{ colorErrors.secondary_color }}
              </p>
            </div>
          </div>
          <div
            class="mt-5 flex flex-col gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p class="text-xs text-gray-500">Tekan Simpan untuk menerapkan warna default.</p>
            <button
              type="button"
              :disabled="isLoading || isSubmitting"
              class="school-default-button inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              @click="handleResetColors"
            >
              Kembalikan ke Warna Default
            </button>
          </div>
        </div>

        <!-- Section 4: Media Sosial & Kontak -->
        <div
          class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md"
        >
          <div class="flex items-center gap-3 mb-5">
            <div
              class="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-bold"
            >
              4
            </div>
            <h2 class="text-lg font-bold text-gray-800">Media Sosial & Kontak</h2>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Facebook URL</label>
              <input
                v-model="form.facebook_url"
                type="text"
                placeholder="https://facebook.com/..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Instagram URL</label>
              <input
                v-model="form.instagram_url"
                type="text"
                placeholder="https://instagram.com/..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">YouTube URL</label>
              <input
                v-model="form.youtube_url"
                type="text"
                placeholder="https://youtube.com/..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">WhatsApp Number</label>
              <input
                v-model="form.whatsapp_number"
                type="text"
                placeholder="Contoh: 628123456789"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">TikTok URL</label>
              <input
                v-model="form.tiktok_url"
                type="text"
                placeholder="https://tiktok.com/@..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition outline-none"
              />
            </div>
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">Twitter URL</label>
              <input
                v-model="form.twitter_url"
                type="text"
                placeholder="https://twitter.com/..."
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition outline-none"
              />
            </div>
            <div class="md:col-span-2 space-y-1">
              <label class="block text-sm font-bold text-gray-700">Jam Operasional</label>
              <input
                v-model="form.operational_hours"
                type="text"
                placeholder="Contoh: Senin - Jumat, 07:30 - 16:00 WIB"
                class="w-full rounded-xl border border-gray-200 py-3 px-4 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition outline-none"
              />
            </div>
          </div>
        </div>

        <!-- Section 5: Keamanan & Token -->
        <div
          class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md"
        >
          <div class="flex items-center gap-3 mb-5">
            <div
              class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold"
            >
              5
            </div>
            <h2 class="text-lg font-bold text-gray-800">Token Akses Sistem</h2>
          </div>
          <div class="space-y-4">
            <div class="space-y-1">
              <label for="pengaturan-access-token" class="block text-sm font-bold text-gray-700"
                >Access Token</label
              >
              <p class="text-xs text-gray-500">
                Status:
                <span
                  :class="hasAccessToken ? 'font-bold text-emerald-600' : 'font-bold text-gray-500'"
                >
                  {{ hasAccessToken ? 'Sudah dikonfigurasi' : 'Belum dikonfigurasi' }}
                </span>
              </p>
              <div class="relative">
                <input
                  id="pengaturan-access-token"
                  v-model="form.access_token"
                  :type="showAccessToken ? 'text' : 'password'"
                  placeholder="Masukkan access token pengganti..."
                  autocomplete="new-password"
                  autocapitalize="none"
                  spellcheck="false"
                  aria-describedby="pengaturan-access-token-help"
                  class="w-full rounded-xl border border-gray-200 py-3 px-4 pr-16 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition outline-none font-mono"
                />
                <button
                  type="button"
                  @click="showAccessToken = !showAccessToken"
                  class="absolute right-3 top-2.5 px-2 py-1 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-100 rounded-lg select-none hover:bg-gray-200 transition"
                >
                  {{ showAccessToken ? 'Hide' : 'Show' }}
                </button>
              </div>
              <p id="pengaturan-access-token-help" class="text-xs text-gray-400">
                Kosongkan jika tidak ingin mengganti token tersimpan.
              </p>
            </div>
            <div class="space-y-1">
              <label for="pengaturan-refresh-token" class="block text-sm font-bold text-gray-700"
                >Refresh Token</label
              >
              <p class="text-xs text-gray-500">
                Status:
                <span
                  :class="
                    hasRefreshToken ? 'font-bold text-emerald-600' : 'font-bold text-gray-500'
                  "
                >
                  {{ hasRefreshToken ? 'Sudah dikonfigurasi' : 'Belum dikonfigurasi' }}
                </span>
              </p>
              <div class="relative">
                <input
                  id="pengaturan-refresh-token"
                  v-model="form.refresh_token"
                  :type="showRefreshToken ? 'text' : 'password'"
                  placeholder="Masukkan refresh token pengganti..."
                  autocomplete="new-password"
                  autocapitalize="none"
                  spellcheck="false"
                  aria-describedby="pengaturan-refresh-token-help"
                  class="w-full rounded-xl border border-gray-200 py-3 px-4 pr-16 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition outline-none font-mono"
                />
                <button
                  type="button"
                  @click="showRefreshToken = !showRefreshToken"
                  class="absolute right-3 top-2.5 px-2 py-1 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-100 rounded-lg select-none hover:bg-gray-200 transition"
                >
                  {{ showRefreshToken ? 'Hide' : 'Show' }}
                </button>
              </div>
              <p id="pengaturan-refresh-token-help" class="text-xs text-gray-400">
                Kosongkan jika tidak ingin mengganti token tersimpan.
              </p>
            </div>
          </div>
        </div>

        <!-- Action Button -->
        <div class="flex justify-end pt-4">
          <button
            type="button"
            @click="handleSubmit"
            :disabled="isSubmitting"
            class="school-primary-button px-8 py-3.5 text-sm font-bold rounded-xl shadow-lg transition disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg
              v-if="isSubmitting"
              class="animate-spin h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              ></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
            </svg>
            {{ isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan' }}
          </button>
        </div>
      </div>

      <!-- Asset Preview Column -->
      <div class="space-y-6">
        <!-- Upload Card Section -->
        <div
          class="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition hover:shadow-md lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto"
        >
          <div class="flex items-center gap-3 mb-5">
            <div
              class="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold"
            >
              6
            </div>
            <h2 class="text-lg font-bold text-gray-800">Media Sekolah</h2>
          </div>

          <!-- Logo Upload & Preview -->
          <div class="space-y-4 mb-8">
            <label class="block text-sm font-bold text-gray-700">Logo Sekolah</label>
            <div
              class="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 hover:border-blue-400 bg-gray-50/50 rounded-xl p-6 transition group relative min-h-[160px]"
              @dragover.prevent
              @drop="onLogoDrop"
            >
              <div v-if="logoPreview || currentLogo" class="relative group">
                <img
                  :src="logoPreview || currentLogo"
                  class="max-h-28 object-contain rounded-lg border bg-white p-1 transition shadow group-hover:scale-105"
                  alt="Preview Logo"
                />
                <div
                  class="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded-lg transition flex items-center justify-center"
                >
                  <span
                    class="text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition"
                    >Klik / Drag untuk ganti</span
                  >
                </div>
              </div>
              <div v-else class="text-center text-gray-400">
                <IconCloudUpload class="mx-auto h-10 w-10 mb-2 text-gray-300" />
                <p class="text-xs font-semibold">Klik atau drag logo ke sini</p>
              </div>
              <input
                type="file"
                @change="onLogoChange"
                accept="image/png, image/jpeg, image/jpg"
                class="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
            <p class="text-[11px] text-gray-400">
              Rekomendasi file JPG, JPEG, atau PNG. Maksimal 2MB.
            </p>
          </div>

          <!-- Icon/Favicon Upload & Preview -->
          <div class="space-y-4">
            <label class="block text-sm font-bold text-gray-700">Icon / Favicon Sekolah</label>
            <div
              class="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 hover:border-rose-400 bg-gray-50/50 rounded-xl p-6 transition group relative min-h-[140px]"
              @dragover.prevent
              @drop="onIconDrop"
            >
              <div v-if="iconPreview || currentIcon" class="relative group">
                <img
                  :src="iconPreview || currentIcon"
                  class="h-14 w-14 object-contain rounded-lg border bg-white p-1 transition shadow group-hover:scale-105"
                  alt="Preview Icon"
                />
                <div
                  class="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded-lg transition flex items-center justify-center"
                >
                  <span
                    class="text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition"
                    >Klik / Drag untuk ganti</span
                  >
                </div>
              </div>
              <div v-else class="text-center text-gray-400">
                <IconCloudUpload class="mx-auto h-10 w-10 mb-2 text-gray-300" />
                <p class="text-xs font-semibold">Klik atau drag icon ke sini</p>
              </div>
              <input
                type="file"
                @change="onIconChange"
                accept="image/png, image/jpeg, image/jpg"
                class="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
            <p class="text-[11px] text-gray-400">
              Rekomendasi file format PNG, JPG, JPEG. Ukuran 256x256 px.
            </p>
          </div>

          <!-- School Building Image -->
          <div class="mt-8 space-y-4 border-t border-gray-100 pt-8">
            <div>
              <label for="pengaturan-foto-bangunan" class="block text-sm font-bold text-gray-700">
                Foto Bangunan Sekolah
              </label>
              <p
                id="pengaturan-foto-bangunan-help"
                class="mt-1 text-[11px] leading-5 text-gray-500"
              >
                Foto tampil memenuhi lebar bagian bawah sidebar dengan gradasi. Crop menggunakan
                rasio tetap 4:5. JPEG, PNG, atau WebP, maksimal 2 MiB. Unggah ulang foto lama untuk
                menyesuaikan komposisi barunya.
              </p>
            </div>

            <div
              class="relative flex min-h-[140px] items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 p-4 transition hover:border-amber-300"
              @dragover.prevent
              @drop="onSidebarBuildingImageDrop"
            >
              <div
                v-if="sidebarBuildingImageDisplay"
                class="aspect-[4/5] w-full overflow-hidden rounded-lg bg-white shadow-sm"
              >
                <img
                  :key="sidebarBuildingImageDisplay"
                  :src="sidebarBuildingImageDisplay"
                  alt="Preview foto bangunan sekolah"
                  class="h-full w-full object-cover"
                  @error="handleSidebarBuildingImagePreviewError"
                />
              </div>
              <div v-else class="px-4 text-center text-gray-400">
                <IconCloudUpload class="mx-auto mb-2 h-9 w-9 text-gray-300" />
                <p
                  v-if="sidebarBuildingImagePreviewFailed"
                  class="text-xs font-semibold text-rose-600"
                  role="alert"
                >
                  Foto tersimpan gagal dimuat. Pilih foto baru atau hapus foto ini.
                </p>
                <p
                  v-else-if="removeSidebarBuildingImage"
                  class="text-xs font-semibold text-rose-600"
                >
                  Foto akan dihapus setelah tombol Simpan ditekan.
                </p>
                <p v-else class="text-xs font-semibold">Pilih atau seret foto bangunan ke sini</p>
              </div>
            </div>

            <input
              id="pengaturan-foto-bangunan"
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              class="peer sr-only"
              :aria-describedby="'pengaturan-foto-bangunan-help'"
              @change="onSidebarBuildingImageChange"
            />

            <div class="flex flex-wrap items-center gap-2">
              <label
                for="pengaturan-foto-bangunan"
                class="inline-flex cursor-pointer items-center rounded-lg school-theme-accent-soft px-3 py-2 text-xs font-bold transition hover:opacity-80 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-slate-700"
              >
                {{
                  currentSidebarBuildingImage || sidebarBuildingImagePreview
                    ? 'Ganti foto'
                    : 'Pilih foto'
                }}
              </label>
              <button
                v-if="
                  !removeSidebarBuildingImage &&
                  (currentSidebarBuildingImage || sidebarBuildingImagePreview)
                "
                type="button"
                class="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                :disabled="isSubmitting"
                aria-label="Hapus foto bangunan sekolah"
                @click="handleRemoveSidebarBuildingImage"
              >
                Hapus foto
              </button>
              <button
                v-if="removeSidebarBuildingImage"
                type="button"
                class="rounded-lg px-3 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-100"
                :disabled="isSubmitting"
                @click="handleCancelRemoveSidebarBuildingImage"
              >
                Batalkan hapus
              </button>
            </div>

            <p v-if="sidebarBuildingImagePreview" class="text-[11px] font-semibold text-amber-700">
              Draft crop belum disimpan.
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Notification Modal -->
    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message-html="notificationMessage"
      :theme-style="themeStyle"
      @close="hideNotification"
    />

    <!-- Image Crop Modal -->
    <ImageCropModal
      :show="showCropModal"
      :image-file="pendingCropFile"
      :aspect-ratio="cropAspectRatio"
      :label="cropTarget ?? ''"
      :accept="
        cropTarget === 'icon'
          ? ['image/png', 'image/jpeg', 'image/jpg']
          : ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      "
      :max-size="2 * 1024 * 1024"
      :theme-style="themeStyle"
      @close="closeCropModal"
      @crop="onCropDone"
    />
  </div>
</template>

<style scoped>
.school-default-button:focus {
  --tw-ring-color: var(--school-secondary);
}

.school-settings-accent {
  color: var(--school-secondary-ink);
}

:global(.dark) .school-settings-accent {
  color: var(--school-secondary-ink-dark);
}

.school-primary-button {
  background: var(--school-secondary);
  color: var(--school-on-secondary);
}

.school-primary-button:hover:not(:disabled) {
  background: var(--school-secondary-hover);
}

.school-primary-button:focus-visible {
  outline: 3px solid var(--school-secondary-border);
  outline-offset: 3px;
}

.school-primary-button:disabled {
  opacity: 0.6;
}
</style>
